-- Extend team shared resources for manager Team Share hub (kind + optional body).
ALTER TABLE public.team_shared_resources
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'resource'
    CHECK (kind IN ('resource', 'idea', 'review', 'feedback')),
  ADD COLUMN IF NOT EXISTS body TEXT;

-- Allow empty url for note-style posts; keep title required.
ALTER TABLE public.team_shared_resources
  ALTER COLUMN url_context DROP NOT NULL;

ALTER TABLE public.team_shared_resources
  ALTER COLUMN url_context SET DEFAULT '';

UPDATE public.team_shared_resources
SET url_context = ''
WHERE url_context IS NULL;
