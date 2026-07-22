-- Make "Mid-level engineer starter skills" the single built-in default competency
-- framework, replacing the previous 11-dimension reference guide, and remove the
-- duplicate framework copies that the old one-click starter button created.

-- 1. Remove the previous built-in reference guide (superseded by the starter skills).
DELETE FROM public.competency_frameworks
WHERE is_system_default = true
  AND name = 'Company Custom 11-Dimension Reference Guide';

-- 2. Seed the mid-level starter skills as the built-in default (only once).
INSERT INTO public.competency_frameworks (name, description, is_system_default, matrix)
SELECT
  'Mid-level engineer starter skills',
  'Starter template. Replace with your company''s skills list later. Aimed at early-career to mid-level engineer proof.',
  true,
  '{
    "categories": {
      "Technical Execution": {
        "summary": "Delivers correct, maintainable code and improves systems you own.",
        "items": [
          "Ships well-tested changes with clear trade-offs documented.",
          "Debugs production issues with evidence and follow-up fixes.",
          "Improves code quality through refactors and review feedback."
        ]
      },
      "System Design": {
        "summary": "Understands how services fit together and designs for operability.",
        "items": [
          "Designs small features with clear interfaces and failure modes.",
          "Documents architecture decisions for the team.",
          "Balances simplicity, reliability, and delivery speed."
        ]
      },
      "Collaboration": {
        "summary": "Works effectively across teammates and stakeholders.",
        "items": [
          "Gives and receives actionable code review feedback.",
          "Unblocks peers through pairing, docs, or timely answers.",
          "Communicates status and risks early in delivery."
        ]
      },
      "Ownership": {
        "summary": "Takes responsibility for outcomes beyond the ticket.",
        "items": [
          "Owns a feature or service area end-to-end through launch.",
          "Follows incidents through postmortem and remediation.",
          "Closes the loop on bugs and customer-facing issues."
        ]
      },
      "Delivery": {
        "summary": "Plans and ships work predictably.",
        "items": [
          "Breaks work into shippable increments with clear Done criteria.",
          "Hits agreed milestones or renegotiates scope early.",
          "Reduces toil with automation or better process."
        ]
      },
      "Mentorship": {
        "summary": "Helps others grow and raises team effectiveness.",
        "items": [
          "Onboards a teammate or documents a runbook others use.",
          "Coaches juniors or interns to basic productivity.",
          "Shares learnings in demos, RFCs, or team forums."
        ]
      },
      "Communication": {
        "summary": "Writes and speaks clearly for technical and non-technical audiences.",
        "items": [
          "Writes clear tickets, PRs, and design notes.",
          "Facilitates alignment in meetings or async threads.",
          "Tailors updates for managers and cross-functional partners."
        ]
      },
      "Impact & Judgment": {
        "summary": "Chooses high-leverage work and makes sound decisions under uncertainty.",
        "items": [
          "Prioritizes work by user or business impact.",
          "Makes decisions with incomplete data and explains why.",
          "Surfaces glue work and invisible wins with evidence."
        ]
      },
      "Reliability": {
        "summary": "Builds and operates software that stays healthy in production.",
        "items": [
          "Adds monitoring, alerts, or dashboards for owned paths.",
          "Improves test coverage on risky areas.",
          "Participates in on-call or incident response with clear actions."
        ]
      },
      "Learning": {
        "summary": "Grows skills deliberately and applies them on the job.",
        "items": [
          "Learns a new tool or domain and applies it in a shipped change.",
          "Turns a failure into a documented lesson for the team.",
          "Seeks feedback and closes skill gaps toward the next level."
        ]
      }
    }
  }'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.competency_frameworks
  WHERE is_system_default = true
    AND name = 'Mid-level engineer starter skills'
);

-- 3. Deduplicate built-in defaults sharing the same name, keeping the earliest.
DELETE FROM public.competency_frameworks a
USING public.competency_frameworks b
WHERE a.is_system_default = true
  AND b.is_system_default = true
  AND a.name = b.name
  AND a.created_at > b.created_at;

-- 4. Remove the duplicate user-owned copies of the starter that the removed
--    one-click button created, repointing any profiles that referenced them to
--    the built-in default. Only untouched copies (matching starter description)
--    are affected, so custom-edited frameworks are preserved.
WITH builtin AS (
  SELECT id
  FROM public.competency_frameworks
  WHERE is_system_default = true
    AND name = 'Mid-level engineer starter skills'
  ORDER BY created_at ASC
  LIMIT 1
),
starter_copies AS (
  SELECT id
  FROM public.competency_frameworks
  WHERE is_system_default = false
    AND name = 'Mid-level engineer starter skills'
    AND description = 'Starter template. Replace with your company''s skills list later. Aimed at early-career to mid-level engineer proof.'
)
UPDATE public.profiles p
SET active_framework_id = (SELECT id FROM builtin)
WHERE p.active_framework_id IN (SELECT id FROM starter_copies);

DELETE FROM public.competency_frameworks
WHERE is_system_default = false
  AND name = 'Mid-level engineer starter skills'
  AND description = 'Starter template. Replace with your company''s skills list later. Aimed at early-career to mid-level engineer proof.';
