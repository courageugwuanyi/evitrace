# Evitrace

**Engineering competency tracking and promotion readiness for engineers and their managers.**

Evitrace helps engineering teams systematically capture evidence, track SMART objectives, run structured promotion reviews, and get clear visibility into readiness against target levels — all in one place.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running the App](#running-the-app)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Chrome Extension (Preview)](#chrome-extension-preview)
- [Contributing](#contributing)

---

## Overview

Evitrace replaces spreadsheets, scattered notes, and memory-reliant promotion conversations. It gives engineers and managers a structured system to:

- Log evidence from real work across tools like GitHub, Jira, Slack, and Confluence
- Define and track SMART objectives with measurable success criteria and private supporting artifacts
- Capture knowledge (challenge → lesson → references) alongside evidence
- Request structured 360° feedback from managers and same-manager peers
- Visualise promotion readiness across competency dimensions with a radar chart
- Share team updates (resources, ideas, reviews, feedback) from the manager workspace
- Manage approvals, manager workspaces, and invite-based reporting lines in-app

The app is built with a Supabase backend (Postgres + Auth + Storage), TanStack Start (React 19 + Vite), and TanStack Query for server-state management. Access control is enforced through Row Level Security (RLS), role helpers, and reporting-relationship policies.

---

## Features

### Dashboard

The home view surfaces the most important information at a glance:

- **Saved this quarter:** evidence saved in the current quarter, not counting archived items
- **Current streak:** weeks in a row with at least one save
- **Waiting on manager:** evidence, objectives, and peer feedback waiting for sign-off
- **Saved per week:** a chart of the last 12 weeks
- **Inbox and Recent evidence tabs:** new work from connected tools to review (with progressive "Show more"), and the latest saves
- **Focus areas:** objectives in progress, with due dates
- **Pinned resources:** links the workspace needs often

### Pagination and Lazy Loading

Lists and tables across the app stay bounded so pages do not grow indefinitely:

- **Paged tables and lists:** Evidence log (25/50/100 rows per page, with page-only select-all, full-filtered CSV export, and working date range filters), Archived Objectives, Assessment Archive and History modal, Knowledge Hub, Manager Direct Reports, and 360 Feedback sent and incoming requests (10 per page).
- **Progressive "Show more":** Objectives board columns, Dashboard inbox, and 1-on-1 agenda topics show 10 items initially and reveal more on demand.
- **Batched and deferred reads:** Unbounded Supabase queries fetch in deterministic 500-row batches so large accounts are not silently truncated. Archived evidence and objectives load only when their views open, pinned links to archived items fetch on demand, and Knowledge Hub embeds use `loading="lazy"`.

The sidebar has a slim strip of areas (Work, Growth, Connect, Settings) and a panel with that area's pages. The panel can be collapsed, and the choice is saved in the browser. When collapsed, pointing at the strip opens it. On a phone, all pages sit in one menu. The manager workspace shows only its own pages. A theme switch offers system, light, and dark. One choice covers the public site, sign-in, and the app. It is saved in the browser and starts as light.

### Manager Workspace

Managers can switch into a dedicated workspace and review connected engineers:

- Team directory and manager dashboard with engineer-level summaries
- **Team Share** — post resources, ideas, team reviews, or feedback notes (optional URL + body); authors can edit or delete their own posts; engineers see a collapsible feed (hidden when empty) with paginated older updates
- Scoped profile workspace with evidence, objectives, readiness, knowledge, feedback, and reports
- One-on-one workspace and business case/calibration surfaces
- Invite-based engineer-manager linking with secure acceptance flow
- Workspace-scoped pinned resources for quick access to key evidence, objectives, knowledge, and reports

### Evidence Log

A chronological, searchable log of everything you've done that demonstrates your competencies:

- Add evidence manually via the Capture Modal (source, competency, category, title, description, link)
- Review and edit entries including manager notes and match state (Yes / No / Somewhat)
- Archive entries to keep your active list clean without losing history
- Restore or permanently delete archived entries
- Filter by skill, status, tool, and date
- Each row shows the title and description together; the match result appears once a manager sets it

### Objectives

SMART objective tracking with a Kanban-style board:

- Create objectives with full SMART fields (Specific, Measurable, Achievable, Relevant, Time-bound)
- Move objectives through **Pending Approval → In Progress → Completed**
- Reorder cards within any board column by dragging (desktop) or using the up/down controls (mobile); the order is saved per column via each objective's `sort_order`
- Completing an objective automatically creates a linked evidence entry
- Define success criteria across three dimensions: Learn, Demonstrate, and Share
- Attach supporting **artifacts** (PDF, images, docs, and similar) stored in a private Supabase Storage bucket (`objective-artifacts`), opened via short-lived signed URLs, not public links
- Archive, restore, or delete objectives as needed
- Board, cards, and the create-objective and capture-evidence modals are responsive and usable on mobile

### Knowledge Hub

A dedicated place to capture what you learned and how you solved hard problems:

- Log challenge → lesson pairs with optional reference links (embed or link display)
- Pin knowledge items into the workspace pinned-resources panel
- Sample knowledge anchors can be shown or dismissed via dashboard sample-content settings
- Extension capture can save into the Knowledge Log without leaving your current context

### Promotion Readiness

The **Promotion Readiness** tab (`/readiness`; legacy `/radar` redirects here) maps your current scores across competency categories and shows the gap to your target level:

- Driven by finalised assessment data — no manual radar input required
- Fully reactive to the currently active competency framework (no hardcoded category schema)
- Shows Top Strength and Primary Gap at a glance
- Hierarchical gap analysis breaks down each category to question level
- Legacy data that no longer maps to the active framework is grouped under **Unmapped History**
- Comparison logic is assessment-aware:
  - `Current` uses the most recent completed assessment
  - `Previous` uses the prior completed assessment (or the initial baseline on first cycle)

### Review Wizard

A step-by-step promotion review tool:

- Walk through competency categories/questions generated from the active framework matrix
- Attach supporting evidence entries to each question
- Rollover prior scores from the latest completed assessment to seed new cycles
- Finalize the session to persist a full assessment snapshot
- Assessment data feeds directly into the readiness and report views

### Reviews & Reports

A record of all past promotion review sessions:

- View full assessment history
- Edit 1-on-1 discussion topics
- Access archived assessments and previous cycles
- Open any historical assessment to re-enter the scoring detail view

### 360° Feedback

Request and respond to structured peer feedback with execution-vector scoring:

- Request feedback from eligible teammates only: your direct manager, engineers you manage, and peer engineers who share the same active/in-handover direct manager (`is_feedback_teammate`)
- Capture continue / stop / start guidance plus an execution vector (below / meeting / above level)
- Insights unlock after an anonymity threshold so individual peer responses stay protected
- Track outgoing requests and incoming responses from one Feedback workspace

### Settings

Full control over your profile and the app's behaviour:

- **Profile** — name, email, current level, target level, job title (session-based saves; SSO or email sign-in link)
- **Team** — manager relationships and invite flows
- **Avatar** — upload a profile photo (stored in Supabase Storage)
- **Notifications** — configure daily reminders, manager approval alerts, weekly digest, browser push, and IANA-based reminder timezone
- **Integrations** (`/settings/integrations`): ways to get work into Evitrace. See [Integrations](#integrations)
- **Capture preferences:** reminder settings plus a switch per tool (Jira, GitHub, Bitbucket, Slack, Teams, Confluence, Notion). The switches save a preference only. Automatic capture is coming soon
- **Framework** — select an active built-in or custom template; four built-in starter skills lists ship, one per career step (**Mid-level engineer**, **Senior engineer**, **Staff engineer**, and **Engineering manager** starter skills), and the one matching the user's onboarding choice is applied on the dashboard (reused, never duplicated; **Mid-level engineer starter skills** is the fallback default); build custom frameworks by hand, import competency matrices as JSON or category CSV, or paste handbook/wiki text (each competency becomes a category with its sub-skills, matching the built-in starter format, with an optional Weight/Level Name/Description scale detected automatically); every import lets you set your own framework name and shows a preview before saving; export templates for editing; delete custom frameworks you added (falls back to the built-in default). Built-in frameworks cannot be deleted, and framework names must be unique so duplicates cannot be created
- **Dashboard** — toggle sample pinned resources and knowledge anchors used for empty-state onboarding; activation card offers the starter skills list that matches the chosen career step plus first proof of work
- Active framework changes update `profiles.active_framework_id` and propagate through shared app context/query state

### Integrations

The public page (`/integrations`), the home page, and Settings share the same list, so they always agree:

| Way to save | Status |
| --- | --- |
| Chrome extension | Available on the Chrome Web Store |
| AI coding tools (Claude Code, Cursor, Codex, others) | Coming soon |
| Work tools (GitHub, GitLab, Bitbucket, Jira, Slack, Teams, Confluence, Notion, PagerDuty) | Coming soon. Paste a link for now |
| Desktop app (Mac, Windows, Linux) | Coming soon. The download buttons say so when clicked |

### Auth & activation (GTM)

- **SSO** — Google and Microsoft
- **Email sign-in link** — email signup/sign-in (no password registration); verifies inbox before use
- **Path chips** — plain-language next career step (mid-level, senior, staff/principal, manager, or not sure) sets `profiles.role_intent` before the main app
- **Public site.** Home (`/`) shows how Evitrace works, with a walkthrough visitors can click through, a grid of the tools people save work from, and a proof section (the founder's own promotion story plus facts about privacy, sign-in, skills lists, and export). Pricing (`/pricing`: Free / Team $12 / Enterprise, with a plan comparison table), integrations (`/integrations`), and the managers page (`/for-managers`) are separate pages. The site opens light and has a dark switch. Sign-in, signup, setup, and the team pilot screen share its look. Start free opens signup, and Request a team pilot opens the manager pilot screen. Design rules live in [`DESIGN.md`](DESIGN.md)
- **Product events** — first-party `product_events` funnel table (landing → signup → framework → evidence → invite → manager review → paid beta)
- **Funnel SQL pack** — twice-weekly success-criteria queries in [`docs/funnel-queries.md`](docs/funnel-queries.md)
- **Paid beta** — `paid_beta_requests` table + event; email locked to verified auth user

### Manager Invites and Access Control

Evitrace includes manager invitation and relationship controls backed by SQL functions and RLS:

- Single-use invite hashes for linking engineers and direct managers
- Idempotent invite acceptance and relationship cleanup protections
- Manager-side visibility into connected engineer profiles
- Same-manager peer cohort for 360 feedback eligibility (SQL helper + app-side mirroring)
- Private objective-artifact storage with owner/manager read policies
- Guardrails for manager actions over engineer assessments/objectives

### Extension Preview

A floating panel inside the web app that simulates the Chrome extension capture experience:

- Uses the same active framework taxonomy as the main app
- Capture Evidence uses Category / Subcategory selectors populated from framework definitions (wrapping dropdowns keep long option text inside the panel); Log Knowledge keeps the challenge → lesson → references flow without framework selectors
- Shows active framework label (including built-in template naming)
- Saves directly to your Evidence Log and Knowledge Log without leaving your current context

### Reminder Scheduling Engine (Extension)

The extension service worker includes a live reminder engine that:

- Syncs reminder preferences from Supabase profile data (`timezone`, `prompt_times`, `weekdays_only`, `snooze_duration_minutes`)
- Uses IANA timezone identifiers (for example `Europe/London`, `America/New_York`) and resolves current offsets dynamically
- Schedules daily primary reminder alarms plus a pre-warning alarm exactly 5 minutes earlier
- Applies weekend suppression when `weekdays_only` is enabled
- Supports reminder snooze cycles and click-through to the evidence workspace

### SEO & Discoverability

- The public marketing landing page is server-rendered for logged-out visitors and crawlers. The `/` route renders the landing during the initial auth check (`landingWhileLoading`), so search engines receive real content instead of an empty app shell. Protected routes stay blank until auth resolves.
- To avoid a landing-page flash when a signed-in user refreshes `/`, the route loader reads the Supabase session cookie during SSR (`src/lib/api/session-hint.functions.ts`, `getServerSessionHint`). When a session cookie is present the server renders a blank shell instead of the landing, so the page goes straight to the dashboard. Logged-out requests and crawlers (no cookie) still receive the full landing.
- Canonical brand metadata (title, description, Open Graph, Twitter Card) is defined once in `src/routes/__root.tsx` and mirrored on the home route (`src/features/home/shell/route-config.ts`).
- `src/routes/__root.tsx` emits JSON-LD structured data (`Organization`, `WebSite`, `SoftwareApplication`) to establish Evitrace as a distinct entity.
- `public/robots.txt` and `public/sitemap.xml` guide crawling; `public/og-image.png` is the branded social share image.

---

## Tech Stack


| Layer           | Technology                                                                |
| --------------- | ------------------------------------------------------------------------- |
| Framework       | [TanStack Start](https://tanstack.com/start) (React 19, Vite, TypeScript) |
| Routing         | [TanStack Router](https://tanstack.com/router)                            |
| Server State    | [TanStack Query v5](https://tanstack.com/query)                           |
| Backend         | [Supabase](https://supabase.com) (Postgres, Auth, Storage)                |
| Styling         | [Tailwind CSS v4](https://tailwindcss.com)                                |
| UI Components   | [Radix UI](https://www.radix-ui.com) + [shadcn/ui](https://ui.shadcn.com) |
| Charts          | [Recharts](https://recharts.org)                                          |
| Animation       | [Framer Motion](https://www.framer.com/motion/)                           |
| Forms           | [React Hook Form](https://react-hook-form.com) + [Zod](https://zod.dev)   |
| Icons           | [Phosphor](https://phosphoricons.com), [Lucide](https://lucide.dev)       |
| Package Manager | [Bun](https://bun.sh)                                                     |


---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) v1.0 or later
- A [Supabase](https://supabase.com) project (free tier works fine)
- [Supabase CLI](https://supabase.com/docs/guides/cli) (for running migrations locally)

### Installation

```bash
git clone https://github.com/courageugwuanyi/evitrace.git
cd evitrace
bun install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Optional: only used by the Chrome extension build (bun run build:ext).
# Points the extension's "Open Web App", capture deep links, session sync, and
# manifest permissions at a specific web app origin. Defaults to
# https://getevitrace.com when unset. Set this to test the extension against a
# local web app.
VITE_WEB_APP_URL=http://localhost:3000
```

The Supabase values are available in your Supabase project under **Settings → API**. These are the public anon credentials — all data access is enforced at the database level via Row Level Security policies.

> The app will throw a clear error at startup if either variable is missing or empty.

### Database Setup

Apply all migrations to your Supabase project:

```bash
supabase db push
```

Or if running locally with the Supabase CLI:

```bash
supabase start
supabase db reset
```

The migrations in `supabase/migrations/` create all tables, indexes, RLS policies, storage buckets, and shared SQL helpers. A dev seed migration (`20260620031501_seed_dev.sql`) is included and guarded to only run against non-production databases.

After applying migrations, regenerate the TypeScript types:

```bash
supabase gen types typescript --local > src/lib/database.types.ts
```

### Running the App

```bash
bun run dev
```

The app will be available on the local Vite dev URL shown in your terminal (typically `http://localhost:5173`).

**Other scripts:**

```bash
bun run build        # Production build
bun run build:ext    # Build Chrome extension bundle into dist-ext/
bun run preview      # Preview production build locally
bun run lint         # ESLint
bun run format       # Prettier
bun run test         # Run tests (Vitest)
```

---

## Project Structure

```
src/
├── context/
│   └── FrameworkContext.tsx           # Active framework provider + normalization hooks
├── features/connect/                  # Integrations list and desktop download, shared by site and app
├── features/marketing/                # Public site: SiteShell, home, pricing, integrations, managers, walkthrough
├── features/home/
│   ├── auth/auth-frame.tsx            # Split-screen layout for sign-in, setup, and team pilot
│   ├── context/WorkspaceContext.tsx   # Manager/engineer workspace scope
│   ├── components/
│   │   ├── ManagerDashboardView.tsx
│   │   ├── TeamSharePanel.tsx         # Manager Team Share feed + composer
│   │   ├── OneOnOneWorkspace.tsx
│   │   ├── BusinessCaseTab.tsx
│   │   └── CalibrationScoreCard.tsx
│   ├── knowledge/                     # Knowledge hub domain + view
│   ├── settings/                      # Profile, team, framework (CSV/JSON), etc.
│   ├── views/                         # Dashboard, evidence, objectives, readiness, feedback, report
│   └── shell/
│       ├── home-route-app.tsx         # Main application shell + view orchestration
│       └── sidebar.tsx                # Two-level sidebar and phone menu
├── lib/
│   ├── theme.ts                       # System/light/dark preference for the site, sign-in, and app
│   ├── supabase.ts                    # Supabase client singleton
│   ├── database.types.ts              # Generated DB types (do not edit manually)
│   ├── auth.tsx                       # AuthContext, AuthProvider, useAuth hook
│   └── api/
│       ├── mappers.ts                 # DB row ↔ UI type converters (pure functions)
│       ├── evidence.ts
│       ├── inbox.ts
│       ├── objectives.ts
│       ├── objective-artifacts.ts     # Private artifact upload + signed-URL open
│       ├── assessments.ts
│       ├── feedback.ts
│       ├── feedback-teammates.ts      # Same-manager peer eligibility helpers
│       ├── team-shared-resources.ts   # Team Share CRUD
│       ├── profile.ts
│       ├── settings.ts
│       ├── frameworks.ts
│       └── dashboard.ts
├── components/
│   ├── brand-logo.tsx                 # BrandMark and BrandLogo
│   ├── ExtensionPopup.tsx             # Standalone extension preview component
│   └── ui/                            # shadcn/ui base components, SegmentedTabs
├── popup.tsx                          # Extension popup entry (Auth + Query + Framework providers)
├── routes/
│   ├── __root.tsx                     # App shell, QueryClientProvider
│   ├── index.tsx                      # Home route
│   ├── pricing.tsx                    # Public pricing page
│   ├── for-managers.tsx               # Public page for managers
│   ├── integrations.tsx               # Public integrations page
│   ├── settings.integrations.tsx      # Integrations inside the app
│   ├── readiness.tsx                  # Promotion Readiness tab
│   ├── radar.tsx                      # Legacy redirect → /readiness
│   ├── invite.tsx                     # Manager invite acceptance flow
│   ├── knowledge.tsx / feedback.tsx / …
│   └── team.$engineerId.$tab.tsx      # Manager-scoped engineer workspace
├── background.ts                      # Extension background worker source (TS)
public/
├── manifest.json                      # Extension Manifest V3 definition
├── background.js                      # Built/served extension service worker entry
├── content.js                         # Web app auth/session bridge content script
├── robots.txt                         # Crawler rules + sitemap reference
├── sitemap.xml                        # Public URLs (/, /pricing, /integrations, /for-managers, /privacy, /terms)
└── og-image.png                       # Branded Open Graph / social share image
supabase/
├── migrations/                        # Timestamped SQL migration files
└── snippets/                          # Security/regression SQL helpers
```

---

## Database Schema

The schema mirrors the app's domain model. Most tables are user-scoped via `user_id` (or authorship columns) with Row Level Security enforced at the database level.


| Table | Purpose |
| --- | --- |
| `profiles` | User profile data (identity, `role_intent`, active framework) |
| `user_settings` | Notification and integration preferences (JSONB) |
| `product_events` | First-party activation funnel events (`landing_view`, `signup_completed`, `framework_set`, …) |
| `paid_beta_requests` | Paid-beta interest rows (verified email; fail-closed with uniqueness) |
| `evidence` | Evidence records with competency, status, and archive state |
| `inbox_events` | Auto-captured integration events pending triage |
| `objectives` | SMART objectives with success criteria (JSONB; may reference private artifact storage paths); `sort_order` drives per-column card order on the board |
| `assessments` | Finalized assessment snapshots and 1:1 topics |
| `assessment_categories` | Per-category assessment rollups |
| `assessment_questions` | Per-question scores, rationale, and linked evidence |
| `feedback` | 360 feedback requests/responses |
| `knowledge_items` | Structured knowledge-capture entries |
| `manager_invites` | Invite tokens and manager-connection state |
| `reporting_relationships` | Engineer↔manager relationship graph |
| `team_shared_resources` | Manager Team Share posts (`kind`: resource / idea / review / feedback; optional `url_context` + `body`) |
| `pinned_resources` | Workspace-pinned evidence/objective/knowledge/report links |
| `notifications` | In-app notification records |
| `competency_frameworks` | Built-in and custom competency framework definitions (four built-in starter skills lists, one per career step: Mid-level, Senior, Staff, and Engineering manager; fallback default is **Mid-level engineer starter skills**; `is_system_default` marks built-ins; unique name per owner prevents duplicates; RLS lets users read built-ins but only insert/update/delete their own non-default rows, so built-ins cannot be deleted or spoofed) |
| `competency_categories` | Framework category/question definitions |

**Storage buckets**

| Bucket | Purpose |
| --- | --- |
| `avatars` | Profile photos |
| `objective-artifacts` | Private objective attachments (owner upload; owner/manager read via RLS; app opens files with signed URLs) |

Key SQL helpers include `is_feedback_teammate(target_user_id)` (manager + same-manager peer eligibility) and `ensure_objective_artifacts_bucket()`.

---

## Chrome Extension (Preview)

The floating **Extension Preview** panel in the web app simulates the extension capture UX. A local Manifest V3 extension is also available for development.

Build and load flow:

1. Run:
  ```bash
   bun run build:ext
  ```
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select `dist-ext/`

> **Targeting a local web app:** the extension's web app origin is baked in at build time from `VITE_WEB_APP_URL` (defaults to `https://getevitrace.com`). Set it to your dev server to test locally, for example add `VITE_WEB_APP_URL=http://localhost:3000` to `.env.local` (then `bun run build:ext` targets localhost automatically) or pass it inline: `VITE_WEB_APP_URL=http://localhost:3000 bun run build:ext`. The build injects that origin into the popup, rewrites the service worker's web app origin, and adds it to the manifest host permissions and content-script matches so "Open Web App", capture deep links, and Supabase session sync (sign in/out between the popup and web app) all use localhost.
>
> **Important:** the extension and the web app must be on the **same origin** for sign in/out to sync, because the session bridge (content script + `chrome.scripting`) only runs on the origin baked into the build. A `localhost` web app plus a `getevitrace.com`-targeted extension will not share a session.
>
> **Packaging for the Chrome Web Store:** run `bun run build:ext:prod`, which forces `VITE_WEB_APP_URL=https://getevitrace.com` and overrides any local `.env.local` value.
>
> After rebuilding, reload the unpacked extension at `chrome://extensions`, then refresh the web app tab so the updated content script is injected.

Current extension capabilities include:

- Share authentication with the web app via `chrome.storage.local`
- Mirror auth/session state through a content-script bridge with safe runtime messaging guards
- Poll and sync reminder preferences from Supabase profile/session context
- IANA-timezone-aware daily scheduling with 5-minute warning notifications
- Primary reminder cards with action buttons (**Log Evidence Now** / **Snooze**)
- Offscreen audio ping before primary reminder delivery
- Direct click-through to the Evitrace evidence workspace tab
- Framework-reactive evidence capture (category/subcategory options come from the active framework; long options render in wrapping dropdowns that stay within the container)

The extension is published on the [Chrome Web Store](https://chromewebstore.google.com/detail/evitrace/gfkngeckhhknpdmnllbjealhhnmgodmj) (next package to upload: **1.0.5**). Package **1.0.5** ships the ribbon logo in the toolbar, store, notification, and popup icons, and leaves website-only files out of the package. Package **1.0.4** keeps the popup signed in whenever the web app is signed in (the popup now persists its mirrored session in `localStorage`, since cookie storage is a no-op on `chrome-extension://` pages), and aligns the shipped service worker with the web app's IANA reminder time zones (for example `America/New_York`), which the previous UTC-offset scheduling could not parse. Local unpacked loading via `dist-ext/` remains available for development. Release notes and upload steps: [`docs/chrome-web-store-release.md`](docs/chrome-web-store-release.md).

---

## Contributing

1. Fork the repository and create a feature branch
2. Run `bun install` and apply the database migrations
3. Make your changes and keep UI/domain/api updates consistent
4. Run `bun run test` and `bunx tsc --noEmit` before opening a PR
5. Open a pull request against `main` with a clear description of what changed and why

---

*Built with care for engineers who want their promotion conversations to be about impact, not memory.*