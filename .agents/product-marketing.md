# Product Marketing Context

*Last updated: 2026-07-20*
*Status: V1 confirmed by founder. Customer-language quotes and proof points still to be filled from real interviews.*

> **Sourcing constraint:** Do not pilot, reference, or sell to the founder's current employer or colleagues there (conflict of interest). Recruit users from outside that org.

## Product Overview
**One-liner:** Evitrace turns the work engineers already do into promotion-ready proof, so 1:1s and review season start from evidence, not memory.
**What it does:** Engineers log evidence of their work, match it to the skills that get them promoted, and track readiness against a target level. Managers review that evidence in 1:1s and build support for promotions. It replaces spreadsheets, scattered notes, and memory.
**Product category:** Engineering career growth / promotion readiness / competency tracking.
**Product type:** B2B SaaS (bottom-up: individual engineer can start free, expands to the manager and team).
**Business model:** Free during beta, no credit card. Provisional paid beta at **$12 / user / month** (team pilot). Signal captured in-app via `paid_beta_requests`.

## Target Audience
**Target companies:** Software teams at startups and scale-ups with a defined or emerging promotion/leveling process. Not yet enterprise.
**Decision-makers:** Both sides matter — the **engineer** (individual user, starts free) and their **engineering manager** (reviews evidence, has budget influence).
**Primary use case:** Capture day-to-day engineering work as evidence, map it to a competency framework, and walk into review season with a clear, defensible promotion case.
**Jobs to be done:**
- Remember and prove what I did this year without digging through tickets, PRs, and chats.
- Make invisible work (mentoring, incidents, unblocking others) visible.
- Give my manager clear examples so my promotion case is easy to support.
**Use cases:**
- Engineer prepping for the next promotion cycle (current wedge: **junior → mid**, per `role_intent`).
- Manager running 1:1s and calibration from real evidence instead of recent memory.

## Personas
| Persona | Cares about | Challenge | Value we promise |
|---------|-------------|-----------|------------------|
| Engineer (user) | Getting promoted, fair recognition | Wins get lost before review season; hard to recall months later | A running record that becomes a promotion case |
| Manager (champion + buyer) | Supporting promotions, fair calibration | Lacks clear examples; remembers only recent work | Evidence-backed reviews and readiness at a glance |

## Problems & Pain Points
**Core problem:** Good work gets lost before review season. Wins live in tickets, pull requests, docs, and chats, and the story is hard to rebuild when reviews open.
**Why alternatives fall short:**
- Spreadsheets and notes rely on memory and manual upkeep.
- Helpful work (mentoring, incidents, unblocking) rarely looks like a launch, so it gets missed.
- Managers remember recent work; earlier impact fades before promotion meetings.
**What it costs them:** Hours digging through tools to reconstruct the year; missed or delayed promotions; under-recognized effort.
**Emotional tension:** Anxiety and unfairness at review time ("I did a lot but can't prove it").

## Competitive Landscape
**Direct (emerging brag-doc / promo-evidence tools):** A small but growing set of tools target the same "track your work for promotion" job. Verify positioning before citing.
- **Workrail** — syncs git metadata and turns engineering activity into draft brag-doc entries you refine. Angle: automation from git.
- **Seekersy** — weekly check-in that feeds an "evidence portfolio." Angle: habit/check-in cadence.
- **CareerClimb** — brag-doc templates plus promotion guides and an app. Angle: content + templates.
- **GetPromoted** — focused on writing the promotion packet itself. Angle: the packet document.
- **Developer EQ** — promotion-brief templates and playbook content (more media/education than product).
- *How they fall short for us:* most center on the brag doc or the packet as a document, not on **evidence mapped to your company's competency framework with a readiness/gap view**, and few build in the **manager review** side. Evitrace covers engineer capture + framework matching + manager review in one place.

**Direct (HR platforms):** Performance/growth platforms (Lattice, 15Five, Culture Amp) — heavier, HR-owned, not engineer-first or evidence-first; overkill for a single engineer's promo case.
**Secondary:** DIY spreadsheets, Notion/Docs "brag documents" (concept popularized by Julia Evans) — free and flexible but manual, memory-reliant, and not tied to a competency framework.
**Indirect:** Doing nothing / relying on the manager's memory at review time.

## Differentiation
**Key differentiators:**
- Engineer-first and evidence-first, not an HR compliance tool.
- Evidence maps directly to a competency framework and target level (readiness view).
- Works with tools the team already uses: GitHub, Jira, Slack, Confluence, GitLab.
- **Capture path:** manual log today; roadmap is auto-capture from those tools with suggested skill mapping so the engineer mostly approves or adjusts in an inbox (not a second full-time brag-doc job).
**How we do it differently:** Capture evidence continuously from real work, match to skills, and show the gap to the next level. Roadmap reduces the "remember to log" failure mode via auto-capture + approve/adjust.
**Why that's better:** Review season starts from proof, not a last-minute scramble. Quiet work and tool-visible work both get a path in.
**Why customers choose us:** Lightweight, engineer-friendly, and cheap enough to adopt bottom-up. (Validate exact wording in interviews.)
**Claim hygiene:** Do not market auto-map / full auto-capture as live until shipped. Say "on the roadmap" or "coming next."

## Objections
| Objection | Response |
|-----------|----------|
| "I can just use a spreadsheet." | Spreadsheets rely on memory and upkeep; Evitrace ties evidence to the skills that get you promoted and shows readiness. |
| "One more tool to maintain." | Manual capture takes seconds today. Roadmap: auto-capture from GitHub/Jira/Slack/etc. with suggested skill mapping; you approve or adjust instead of rebuilding the year. Quiet work tools never see still gets a fast manual log. |
| "Is my data private?" | Data is workspace-scoped; supporting artifacts use short-lived signed URLs, not public links. |
| "Will my manager actually use it?" | Managers get a review workspace and readiness at a glance for 1:1s and calibration. |

**Anti-persona:** Large enterprises needing formal HRIS integration and compliance; teams with no promotion/leveling process at all.

## Switching Dynamics
**Push:** Painful, memory-reliant review prep; good work getting overlooked.
**Pull:** A running evidence log that turns into a promotion case with little effort.
**Habit:** Spreadsheets, brag docs, and "I'll remember it later."
**Anxiety:** "Is it worth setting up?" and "Will my manager engage with it?"

## Customer Language
**How they describe the problem:**
- [PLACEHOLDER — capture verbatim in your first 5 interviews] e.g. "It's promo season and I can't remember what I shipped."
**How they describe us:**
- [PLACEHOLDER — capture verbatim after demos]
**Words to use:** save, match, evidence, proof, promotion, readiness, review season, 1:1. (Plain language; per copy-style rule, prefer "skills that get you promoted" over "ladder.")
**Words to avoid:** em dashes; unexplained jargon (IC, SE, ladder, calibration matrix) in first-run/marketing copy.
**Glossary:**
| Term | Meaning |
|------|---------|
| Evidence | A logged example of work that demonstrates a competency |
| Competency framework | Your company's skills list for each level |
| Readiness | How current evidence maps to the target level, with the gap |

## Brand Voice
**Tone:** Clear, supportive, credible. Written for engineers who dislike marketing-speak.
**Style:** Direct and concrete; plain language a non-engineer can follow.
**Personality:** Practical, honest, quietly confident, engineer-friendly.

## Proof Points
**Metrics:** None yet (pre-validation). North-star for the next 14 days: ≥20 junior→mid signups OR ≥5 users who set a framework + log first evidence (see `docs/funnel-queries.md`).
**Customers:** 0 active users. (An internal manager expressed interest but is excluded as a user/reference due to conflict of interest, see sourcing constraint above.)
**Testimonials:** None yet.
**Value themes:**
| Theme | Proof |
|-------|-------|
| Start reviews from evidence, not memory | [Needs user story] |
| Make invisible work visible | [Needs user story] |

## Goals
**Business goal:** Validate demand for evidence-based promotion tracking before scaling any channel.
**Conversion action:** Signup → set competency framework → log first evidence (activation). Secondary: `paid_beta_requested` ($12/user/mo interest).
**Current metrics:** Instrumented via `public.product_events`; budget under $200/mo; team of 1 (founder-led).
