-- Harden in-app notifications:
-- 1) Expand event types and add deep-link href
-- 2) SECURITY DEFINER insert path with authenticated create_notification RPC
-- 3) Remove noisy evidence self-notify trigger
-- 4) Notify on invite accept / manager disconnect from existing RPCs

ALTER TYPE public.notification_event_type ADD VALUE IF NOT EXISTS 'team';
ALTER TYPE public.notification_event_type ADD VALUE IF NOT EXISTS 'evidence';
ALTER TYPE public.notification_event_type ADD VALUE IF NOT EXISTS 'business_case';

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS href TEXT;

-- Internal insert helper (not granted to clients)
CREATE OR REPLACE FUNCTION public.insert_notification(
    p_user_id UUID,
    p_type public.notification_event_type,
    p_title TEXT,
    p_description TEXT,
    p_href TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    new_id UUID;
BEGIN
    IF p_user_id IS NULL
       OR p_title IS NULL
       OR btrim(p_title) = ''
       OR p_description IS NULL
       OR btrim(p_description) = '' THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.notifications (
        user_id,
        type,
        title,
        description,
        href,
        is_read
    ) VALUES (
        p_user_id,
        p_type,
        btrim(p_title),
        btrim(p_description),
        NULLIF(btrim(COALESCE(p_href, '')), ''),
        false
    )
    RETURNING id INTO new_id;

    RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.insert_notification(UUID, public.notification_event_type, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.insert_notification(UUID, public.notification_event_type, TEXT, TEXT, TEXT) FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.can_notify_user(actor_id UUID, target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT actor_id IS NOT NULL
      AND target_user_id IS NOT NULL
      AND actor_id <> target_user_id
      AND (
          EXISTS (
              SELECT 1
              FROM public.reporting_relationships rr
              WHERE rr.status IN (
                      'active'::management_transition_status,
                      'in_handover'::management_transition_status
                  )
                AND (
                      (rr.manager_id = actor_id AND rr.engineer_id = target_user_id)
                      OR (rr.engineer_id = actor_id AND rr.manager_id = target_user_id)
                  )
          )
          OR EXISTS (
              SELECT 1
              FROM public.three_sixty_feedback t
              WHERE (t.engineer_id = actor_id AND t.reviewer_id = target_user_id)
                 OR (t.reviewer_id = actor_id AND t.engineer_id = target_user_id)
          )
      );
$$;

REVOKE ALL ON FUNCTION public.can_notify_user(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_notify_user(UUID, UUID) TO authenticated;

-- Authenticated cross-user notify entrypoint
CREATE OR REPLACE FUNCTION public.create_notification(
    p_user_id UUID,
    p_type public.notification_event_type,
    p_title TEXT,
    p_description TEXT,
    p_href TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller UUID := auth.uid();
BEGIN
    IF caller IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF NOT public.can_notify_user(caller, p_user_id) THEN
        RAISE EXCEPTION 'Not allowed to notify this user';
    END IF;

    RETURN public.insert_notification(
        p_user_id,
        p_type,
        p_title,
        p_description,
        p_href
    );
END;
$$;

REVOKE ALL ON FUNCTION public.create_notification(UUID, public.notification_event_type, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_notification(UUID, public.notification_event_type, TEXT, TEXT, TEXT) TO authenticated;

-- Evidence CRUD should not self-notify (was breaking account delete + inbox noise)
DROP TRIGGER IF EXISTS on_evidence_change ON public.evidence;
DROP FUNCTION IF EXISTS public.process_evidence_notification();

-- Disconnect: notify managers before relationships are archived
CREATE OR REPLACE FUNCTION public.disconnect_manager_connection()
RETURNS VOID
SECURITY DEFINER
SET search_path = public, auth AS $$
DECLARE
    mgr RECORD;
BEGIN
    FOR mgr IN
        SELECT DISTINCT rr.manager_id
        FROM public.reporting_relationships rr
        WHERE rr.engineer_id = auth.uid()
          AND rr.status IN (
              'active'::management_transition_status,
              'in_handover'::management_transition_status
          )
    LOOP
        PERFORM public.insert_notification(
            mgr.manager_id,
            'team'::public.notification_event_type,
            'Engineer disconnected',
            'An engineer revoked your manager access to their workspace.',
            '/'
        );
    END LOOP;

    UPDATE public.reporting_relationships
    SET
        status = 'archived'::management_transition_status,
        ends_at = COALESCE(ends_at, now())
    WHERE engineer_id = auth.uid()
      AND status IN ('active', 'in_handover');

    UPDATE public.manager_invites
    SET
        used_at = now(),
        used_by = COALESCE(used_by, auth.uid())
    WHERE engineer_id = auth.uid()
      AND used_at IS NULL;
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION public.disconnect_manager_connection() TO authenticated;

-- Invite accept: notify engineer when a manager connects
CREATE OR REPLACE FUNCTION public.accept_manager_invite(
    target_hash TEXT,
    current_manager_id UUID
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public AS $$
DECLARE
    matched_invite RECORD;
    active_manager_name TEXT;
    existing_same_relationship_id UUID;
    requested_relation management_relationship_role;
BEGIN
    IF auth.uid() IS NULL OR auth.uid() <> current_manager_id THEN
        RAISE EXCEPTION 'Access denied: caller identity does not match current_manager_id.';
    END IF;

    SELECT i.id, i.engineer_id, i.relation_type, i.expires_at
    INTO matched_invite
    FROM public.manager_invites i
    WHERE i.code_hash = target_hash
      AND i.used_at IS NULL
      AND i.expires_at > now()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'INVALID_OR_EXPIRED',
            'message', 'Invitation is invalid, previously redeemed, or expired.'
        );
    END IF;

    requested_relation := CASE
        WHEN matched_invite.relation_type = 'manager' THEN 'direct_manager'::management_relationship_role
        ELSE 'skip_level'::management_relationship_role
    END;

    IF matched_invite.engineer_id = current_manager_id THEN
        RETURN jsonb_build_object(
            'success', false,
            'error_code', 'INVALID_OR_EXPIRED',
            'message', 'Accounts cannot self-report.'
        );
    END IF;

    SELECT id
    INTO existing_same_relationship_id
    FROM public.reporting_relationships
    WHERE engineer_id = matched_invite.engineer_id
      AND manager_id = current_manager_id
      AND relation_type = requested_relation
      AND status = 'active'::management_transition_status
    LIMIT 1;

    IF FOUND THEN
        UPDATE public.manager_invites
        SET used_at = now(), used_by = current_manager_id
        WHERE id = matched_invite.id
          AND used_at IS NULL;

        RETURN jsonb_build_object(
            'success', true,
            'already_linked', true,
            'engineer_id', matched_invite.engineer_id,
            'relation_type', matched_invite.relation_type,
            'message', 'Teammate connection already actively configured.'
        );
    END IF;

    IF requested_relation = 'direct_manager'::management_relationship_role THEN
        UPDATE public.reporting_relationships
        SET status = 'archived'::management_transition_status,
            ends_at = COALESCE(ends_at, now())
        WHERE engineer_id = current_manager_id
          AND manager_id = matched_invite.engineer_id
          AND relation_type = 'direct_manager'::management_relationship_role
          AND status IN ('active'::management_transition_status, 'in_handover'::management_transition_status);
    END IF;

    IF requested_relation = 'direct_manager'::management_relationship_role THEN
        SELECT p.full_name
        INTO active_manager_name
        FROM public.reporting_relationships rr
        LEFT JOIN public.profiles p ON p.id = rr.manager_id
        WHERE rr.engineer_id = matched_invite.engineer_id
          AND rr.relation_type = 'direct_manager'::management_relationship_role
          AND rr.status = 'active'::management_transition_status
        LIMIT 1;

        IF FOUND AND current_manager_id NOT IN (
            SELECT rr.manager_id
            FROM public.reporting_relationships rr
            WHERE rr.engineer_id = matched_invite.engineer_id
              AND rr.relation_type = 'direct_manager'::management_relationship_role
              AND rr.status = 'active'::management_transition_status
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'error_code', 'ACTIVE_MANAGER_CONFLICT',
                'active_manager', coalesce(nullif(active_manager_name, ''), 'another manager'),
                'message', 'This engineer already has an active direct manager assigned.'
            );
        END IF;
    END IF;

    INSERT INTO public.reporting_relationships (
        engineer_id,
        manager_id,
        relation_type,
        status
    ) VALUES (
        matched_invite.engineer_id,
        current_manager_id,
        requested_relation,
        'active'::management_transition_status
    );

    UPDATE public.manager_invites
    SET used_at = now(), used_by = current_manager_id
    WHERE id = matched_invite.id
      AND used_at IS NULL;

    INSERT INTO public.access_audit_log (
        actor_id,
        event_type,
        description
    ) VALUES (
        current_manager_id,
        'INVITE_REDEEMED',
        'Manager successfully claimed access token boundary for engineer ID: ' || matched_invite.engineer_id
    );

    PERFORM public.insert_notification(
        matched_invite.engineer_id,
        'team'::public.notification_event_type,
        'Manager connected',
        'A manager accepted your invite and can now access your workspace.',
        '/settings/team'
    );

    RETURN jsonb_build_object(
        'success', true,
        'engineer_id', matched_invite.engineer_id,
        'relation_type', matched_invite.relation_type,
        'message', 'Teammate connection completed successfully.'
    );
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION public.accept_manager_invite(TEXT, UUID) TO authenticated;

-- Handover sign-off notifies engineer + active new manager before relationships change
CREATE OR REPLACE FUNCTION public.notify_handover_sign_off(p_engineer_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller UUID := auth.uid();
    new_manager_id UUID;
BEGIN
    IF caller IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.reporting_relationships rr
        WHERE rr.engineer_id = p_engineer_id
          AND rr.manager_id = caller
          AND rr.relation_type = 'direct_manager'::management_relationship_role
          AND rr.status = 'in_handover'::management_transition_status
    ) THEN
        RAISE EXCEPTION 'No in-progress handover found for this engineer.';
    END IF;

    PERFORM public.insert_notification(
        p_engineer_id,
        'team'::public.notification_event_type,
        'Manager handover complete',
        'Your previous manager signed off the handover dossier for the incoming manager.',
        '/settings/team'
    );

    SELECT rr.manager_id
    INTO new_manager_id
    FROM public.reporting_relationships rr
    WHERE rr.engineer_id = p_engineer_id
      AND rr.relation_type = 'direct_manager'::management_relationship_role
      AND rr.status = 'active'::management_transition_status
      AND rr.manager_id <> caller
    LIMIT 1;

    IF new_manager_id IS NOT NULL THEN
        PERFORM public.insert_notification(
            new_manager_id,
            'team'::public.notification_event_type,
            'Handover dossier ready',
            'The previous manager signed off. A handover dossier is available for this engineer.',
            '/team/' || p_engineer_id::text || '/evidence'
        );
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_handover_sign_off(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_handover_sign_off(UUID) TO authenticated;
