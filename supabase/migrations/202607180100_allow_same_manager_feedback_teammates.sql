-- Engineers who share an active/in_handover direct manager form one feedback team.
-- Example: A, B, C, D all report to E → each can request feedback from the others and from E.

CREATE OR REPLACE FUNCTION public.is_feedback_teammate(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    target_user_id IS NOT NULL
    AND (SELECT auth.uid()) IS NOT NULL
    AND target_user_id <> (SELECT auth.uid())
    AND (
      -- Target is my direct manager.
      EXISTS (
        SELECT 1
        FROM public.reporting_relationships r
        WHERE r.engineer_id = (SELECT auth.uid())
          AND r.manager_id = target_user_id
          AND r.relation_type = 'direct_manager'::management_relationship_role
          AND r.status IN (
            'active'::management_transition_status,
            'in_handover'::management_transition_status
          )
      )
      -- I am the target's direct manager.
      OR EXISTS (
        SELECT 1
        FROM public.reporting_relationships r
        WHERE r.manager_id = (SELECT auth.uid())
          AND r.engineer_id = target_user_id
          AND r.relation_type = 'direct_manager'::management_relationship_role
          AND r.status IN (
            'active'::management_transition_status,
            'in_handover'::management_transition_status
          )
      )
      -- We share the same direct manager (indirect peers via that manager).
      OR EXISTS (
        SELECT 1
        FROM public.reporting_relationships mine
        INNER JOIN public.reporting_relationships peer
          ON peer.manager_id = mine.manager_id
         AND peer.engineer_id <> mine.engineer_id
        WHERE mine.engineer_id = (SELECT auth.uid())
          AND peer.engineer_id = target_user_id
          AND mine.relation_type = 'direct_manager'::management_relationship_role
          AND peer.relation_type = 'direct_manager'::management_relationship_role
          AND mine.status IN (
            'active'::management_transition_status,
            'in_handover'::management_transition_status
          )
          AND peer.status IN (
            'active'::management_transition_status,
            'in_handover'::management_transition_status
          )
      )
    );
$$;

REVOKE ALL ON FUNCTION public.is_feedback_teammate(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_feedback_teammate(UUID) TO authenticated;

DROP POLICY IF EXISTS "Engineers can view same-manager peer profiles" ON public.profiles;
CREATE POLICY "Engineers can view same-manager peer profiles"
ON public.profiles
FOR SELECT
USING (public.is_feedback_teammate(id));

-- Engineers may only request feedback from people in their manager-linked team.
-- Managers may still seed requests for their reportees.
DROP POLICY IF EXISTS "Managers or engineers can seed approved reviewer pool"
  ON public.three_sixty_feedback;
CREATE POLICY "Managers or engineers can seed approved reviewer pool"
  ON public.three_sixty_feedback FOR INSERT
  WITH CHECK (
    (
      auth.uid() = engineer_id
      AND public.is_feedback_teammate(reviewer_id)
    )
    OR EXISTS (
      SELECT 1
      FROM public.reporting_relationships
      WHERE manager_id = auth.uid()
        AND engineer_id = three_sixty_feedback.engineer_id
        AND status = 'active'::management_transition_status
    )
  );
