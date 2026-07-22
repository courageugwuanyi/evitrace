-- Allow engineers to reorder objective cards within each board column.
-- A per-row sort_order drives the display order inside a status column.

ALTER TABLE public.objectives
ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- Seed existing rows with a deterministic order per user + status so the board
-- keeps its current (due-date) ordering until the user rearranges cards.
WITH ordered AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, status
      ORDER BY due ASC, created_at ASC
    ) - 1 AS rn
  FROM public.objectives
)
UPDATE public.objectives o
SET sort_order = ordered.rn
FROM ordered
WHERE o.id = ordered.id;
