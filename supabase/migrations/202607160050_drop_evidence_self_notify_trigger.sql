-- Completing an objective auto-inserts an evidence row. The legacy
-- on_evidence_change trigger then notified the actor with
-- "Evidence logged successfully" / "system verification data...", which
-- mismatched the real action and self-notified. Remove it permanently.

DROP TRIGGER IF EXISTS on_evidence_change ON public.evidence;
DROP FUNCTION IF EXISTS public.process_evidence_notification();
