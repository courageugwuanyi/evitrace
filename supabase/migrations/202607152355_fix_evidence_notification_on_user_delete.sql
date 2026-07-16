-- Account deletion cascades to evidence rows. The AFTER DELETE trigger was
-- inserting a notification for that user after auth.users was already gone,
-- which violated notifications_user_id_fkey. Skip notification inserts when
-- the owning user no longer exists.

CREATE OR REPLACE FUNCTION public.process_evidence_notification()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        IF EXISTS (SELECT 1 FROM auth.users WHERE id = NEW.user_id) THEN
            INSERT INTO public.notifications (user_id, type, title, description)
            VALUES (
                NEW.user_id,
                'auto_capture'::notification_event_type,
                'Evidence logged successfully',
                'New system verification data matching item ' || COALESCE(NEW.title, 'Evidence') || ' has been stored.'
            );
        END IF;
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE' AND OLD.is_archived = false AND NEW.is_archived = true) THEN
        IF EXISTS (SELECT 1 FROM auth.users WHERE id = NEW.user_id) THEN
            INSERT INTO public.notifications (user_id, type, title, description)
            VALUES (
                NEW.user_id,
                'assessment'::notification_event_type,
                'Evidence item archived',
                'Your tracking artifact "' || COALESCE(NEW.title, 'Evidence') || '" has been moved to Archives.'
            );
        END IF;
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        IF EXISTS (SELECT 1 FROM auth.users WHERE id = OLD.user_id) THEN
            INSERT INTO public.notifications (user_id, type, title, description)
            VALUES (
                OLD.user_id,
                'assessment'::notification_event_type,
                'Evidence item deleted',
                'Your tracking artifact "' || COALESCE(OLD.title, 'Evidence') || '" was permanently removed.'
            );
        END IF;
        RETURN OLD;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
