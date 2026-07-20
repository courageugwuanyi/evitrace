-- GTM activation: product funnel events, paid-beta interest, role_intent on profiles.

-- ── profiles.role_intent ─────────────────────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role_intent text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_intent_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_intent_check
  CHECK (
    role_intent IS NULL
    OR role_intent IN (
      'junior_to_mid',
      'mid_to_senior',
      'senior_to_staff',
      'manager',
      'other'
    )
  );

-- Ensure active_framework_id exists (added in earlier frameworks migration; safe no-op).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS active_framework_id uuid
  REFERENCES public.competency_frameworks(id) ON DELETE SET NULL;

-- ── product_events ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL,
  anon_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  props jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.product_events
  DROP CONSTRAINT IF EXISTS product_events_event_check;

ALTER TABLE public.product_events
  ADD CONSTRAINT product_events_event_check
  CHECK (
    event IN (
      'landing_view',
      'primary_cta_clicked',
      'signup_started',
      'signup_completed',
      'framework_set',
      'evidence_created',
      'weekly_active_log',
      'manager_invite_sent',
      'manager_review_action',
      'paid_beta_requested',
      'extension_installed',
      'track_failed'
    )
  );

CREATE INDEX IF NOT EXISTS product_events_event_created_at_idx
  ON public.product_events (event, created_at DESC);

CREATE INDEX IF NOT EXISTS product_events_user_id_created_at_idx
  ON public.product_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS product_events_anon_id_idx
  ON public.product_events (anon_id)
  WHERE anon_id IS NOT NULL;

ALTER TABLE public.product_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_events_select_own ON public.product_events;
CREATE POLICY product_events_select_own
  ON public.product_events
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS product_events_insert_authenticated ON public.product_events;
CREATE POLICY product_events_insert_authenticated
  ON public.product_events
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS product_events_insert_anon ON public.product_events;
CREATE POLICY product_events_insert_anon
  ON public.product_events
  FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
    AND anon_id IS NOT NULL
    AND char_length(anon_id) BETWEEN 8 AND 128
    AND event IN (
      'landing_view',
      'primary_cta_clicked',
      'signup_started',
      'paid_beta_requested',
      'extension_installed'
    )
  );

-- ── paid_beta_requests ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.paid_beta_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email text NOT NULL,
  role_intent text,
  start_date date,
  stated_price_ack boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending', 'confirmed', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS paid_beta_requests_one_open_per_user
  ON public.paid_beta_requests (user_id)
  WHERE user_id IS NOT NULL AND status IN ('pending', 'confirmed');

CREATE UNIQUE INDEX IF NOT EXISTS paid_beta_requests_one_open_per_email
  ON public.paid_beta_requests (lower(email))
  WHERE status IN ('pending', 'confirmed');

ALTER TABLE public.paid_beta_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS paid_beta_requests_select_own ON public.paid_beta_requests;
CREATE POLICY paid_beta_requests_select_own
  ON public.paid_beta_requests
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS paid_beta_requests_insert_own ON public.paid_beta_requests;
CREATE POLICY paid_beta_requests_insert_own
  ON public.paid_beta_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS paid_beta_requests_update_own ON public.paid_beta_requests;
CREATE POLICY paid_beta_requests_update_own
  ON public.paid_beta_requests
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
