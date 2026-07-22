-- Make competency frameworks duplicate-proof and protect built-in defaults.
--   1. Promote the mid-level starter to a built-in default if one is missing.
--   2. Collapse duplicate frameworks (built-in and user-owned) down to one copy.
--   3. Add unique indexes so duplicates cannot be created again.
--   4. Rewrite RLS so users cannot delete or spoof built-in frameworks.

-- System defaults are owned by no one, so user_id must be nullable. Safe no-op if
-- it is already nullable.
ALTER TABLE public.competency_frameworks ALTER COLUMN user_id DROP NOT NULL;

-- 1. Promote the earliest user-owned starter copy to the built-in default when no
--    built-in exists yet (e.g. environments that skipped the seed migration).
WITH promote AS (
  SELECT id
  FROM public.competency_frameworks
  WHERE is_system_default = false
    AND name = 'Mid-level engineer starter skills'
    AND NOT EXISTS (
      SELECT 1
      FROM public.competency_frameworks
      WHERE is_system_default = true
        AND name = 'Mid-level engineer starter skills'
    )
  ORDER BY created_at ASC
  LIMIT 1
)
UPDATE public.competency_frameworks c
SET is_system_default = true,
    user_id = NULL
FROM promote
WHERE c.id = promote.id;

-- 2a. Deduplicate built-in defaults sharing a name (case-insensitive), keeping the
--     earliest. Repoint any profiles that referenced a removed copy.
WITH ranked AS (
  SELECT
    id,
    lower(name) AS norm_name,
    ROW_NUMBER() OVER (PARTITION BY lower(name) ORDER BY created_at ASC, id ASC) AS rn,
    FIRST_VALUE(id) OVER (
      PARTITION BY lower(name) ORDER BY created_at ASC, id ASC
    ) AS keep_id
  FROM public.competency_frameworks
  WHERE is_system_default = true
),
dupes AS (SELECT id, keep_id FROM ranked WHERE rn > 1)
UPDATE public.profiles p
SET active_framework_id = d.keep_id
FROM dupes d
WHERE p.active_framework_id = d.id;

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY lower(name) ORDER BY created_at ASC, id ASC) AS rn
  FROM public.competency_frameworks
  WHERE is_system_default = true
)
DELETE FROM public.competency_frameworks
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- 2b. Remove user-owned frameworks whose name collides with a built-in default
--     (e.g. old one-click starter copies). Repoint profiles to the built-in.
WITH builtins AS (
  SELECT id, lower(name) AS norm_name
  FROM public.competency_frameworks
  WHERE is_system_default = true
),
collisions AS (
  SELECT c.id, b.id AS builtin_id
  FROM public.competency_frameworks c
  JOIN builtins b ON lower(c.name) = b.norm_name
  WHERE c.is_system_default = false
)
UPDATE public.profiles p
SET active_framework_id = col.builtin_id
FROM collisions col
WHERE p.active_framework_id = col.id;

WITH builtins AS (
  SELECT lower(name) AS norm_name
  FROM public.competency_frameworks
  WHERE is_system_default = true
)
DELETE FROM public.competency_frameworks c
USING builtins b
WHERE c.is_system_default = false
  AND lower(c.name) = b.norm_name;

-- 2c. Deduplicate a user's own frameworks sharing a name, keeping the earliest and
--     repointing their profile if it referenced a removed copy.
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, lower(name) ORDER BY created_at ASC, id ASC
    ) AS rn,
    FIRST_VALUE(id) OVER (
      PARTITION BY user_id, lower(name) ORDER BY created_at ASC, id ASC
    ) AS keep_id
  FROM public.competency_frameworks
  WHERE is_system_default = false
    AND user_id IS NOT NULL
),
dupes AS (SELECT id, keep_id FROM ranked WHERE rn > 1)
UPDATE public.profiles p
SET active_framework_id = d.keep_id
FROM dupes d
WHERE p.active_framework_id = d.id;

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, lower(name) ORDER BY created_at ASC, id ASC
    ) AS rn
  FROM public.competency_frameworks
  WHERE is_system_default = false
    AND user_id IS NOT NULL
)
DELETE FROM public.competency_frameworks
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- 3. Prevent future duplicates via unique indexes on the normalized name.
CREATE UNIQUE INDEX IF NOT EXISTS competency_frameworks_system_default_name_key
  ON public.competency_frameworks (lower(name))
  WHERE is_system_default = true;

CREATE UNIQUE INDEX IF NOT EXISTS competency_frameworks_user_name_key
  ON public.competency_frameworks (user_id, lower(name))
  WHERE is_system_default = false AND user_id IS NOT NULL;

-- 4. Rewrite RLS so built-in frameworks are read-only for users. Users can read
--    built-ins + their own rows, but can only insert/update/delete their own
--    non-default rows (so they cannot delete or spoof a built-in).
DROP POLICY IF EXISTS "Anyone can view system defaults, users can manage own frameworks"
  ON public.competency_frameworks;
DROP POLICY IF EXISTS "Users can select own frameworks" ON public.competency_frameworks;
DROP POLICY IF EXISTS "Users can insert own frameworks" ON public.competency_frameworks;
DROP POLICY IF EXISTS "Users can update own frameworks" ON public.competency_frameworks;
DROP POLICY IF EXISTS "Users can delete own frameworks" ON public.competency_frameworks;

CREATE POLICY "frameworks_select_default_or_own"
  ON public.competency_frameworks
  FOR SELECT
  USING (is_system_default = true OR auth.uid() = user_id);

CREATE POLICY "frameworks_insert_own_non_default"
  ON public.competency_frameworks
  FOR INSERT
  WITH CHECK (auth.uid() = user_id AND is_system_default = false);

CREATE POLICY "frameworks_update_own_non_default"
  ON public.competency_frameworks
  FOR UPDATE
  USING (auth.uid() = user_id AND is_system_default = false)
  WITH CHECK (auth.uid() = user_id AND is_system_default = false);

CREATE POLICY "frameworks_delete_own_non_default"
  ON public.competency_frameworks
  FOR DELETE
  USING (auth.uid() = user_id AND is_system_default = false);
