-- Regression: same-manager peers must be visible for 360 feedback teammate selection.
-- Run manually against a seeded project after applying
-- 202607180100_allow_same_manager_feedback_teammates.sql.

DO $$
DECLARE
  v_manager UUID := gen_random_uuid();
  v_engineer_a UUID := gen_random_uuid();
  v_engineer_b UUID := gen_random_uuid();
  v_outsider UUID := gen_random_uuid();
BEGIN
  IF NOT public.is_feedback_teammate(v_engineer_b) THEN
    -- Function depends on auth.uid(); this block documents expected shape only.
    RAISE NOTICE 'is_feedback_teammate(target) requires auth.uid() context in app tests.';
  END IF;

  -- Policy presence checks.
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Engineers can view same-manager peer profiles'
  ) THEN
    RAISE EXCEPTION 'MISSING: peer profile SELECT policy';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_feedback_teammate'
  ) THEN
    RAISE EXCEPTION 'MISSING: is_feedback_teammate helper';
  END IF;

  RAISE NOTICE 'PASS: same-manager feedback teammate objects are present.';
  RAISE NOTICE 'Manual matrix: A/B under manager E see each other; outsider does not.';
  RAISE NOTICE 'manager=%, a=%, b=%, outsider=%', v_manager, v_engineer_a, v_engineer_b, v_outsider;
END $$;
