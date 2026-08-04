# Evitrace demo seed data (fully fictional, safe for public demos)

Use this to seed accounts for the demo video and screenshots. Everything here is invented. No real company, product, customer, colleague, or internal link is used. Do not paste real employer data into the demo.

The competency **structure** (category names and junior→mid competencies) is generic industry framing, not proprietary.

---

## Demo accounts to create

| Role | Name | Email | Purpose in demo |
|------|------|-------|-----------------|
| Engineer (primary) | Maya Chen | maya.demo@evitrace.app | The main character. Rich evidence log + readiness. |
| Engineer (secondary) | Diego Santos | diego.demo@evitrace.app | Shows a second user + manager reviewing more than one report. |
| Manager | Priya Nair | priya.demo@evitrace.app | Reviews evidence, adds match states + notes, runs 1:1 view. |

Fictional company: **Brightforge** (a developer-productivity SaaS). Fictional products: **Formflow** (forms), **Panels** (dashboard widgets), **Threads** (community). Use a real inbox you control with plus-addressing if the addresses above aren't deliverable (e.g. `youremail+maya@gmail.com`).

---

## Competency framework (Level 2 → Level 3: Junior → Mid)

Set this as the active framework for the demo. Categories and sample competencies:

**Analytical Thinking**
- Identifies critical connections and patterns in information/data
- Draws logical conclusions based on in-depth analysis
- Anticipates obstacles considering next steps

**Communication**
- Elicits comments or feedback on what has been said

**Software Tooling**
- Maintains documentation of tool usage
- Troubleshoots simple issues with development tools

**Build & Deployment**
- Explains what a build is and how to deploy to different environments
- Interprets build results to fix local build problems

**Engineering Quality**
- Follows common testing strategies and writes simple tests
- Understands basic testing types and their differences

**Organization & Patterns**
- Follows and replicates design patterns with support
- Improves readability of larger, more complex code

**Engineering for User Experience**
- Awareness of the goals of good UX (consistency, ease of use, efficiency)
- Uses a design system as directed

**Environments**
- Supports the resolution of environment-specific issues
- Uses appropriate datastores with guidance

**Languages & Framework**
- Describes what code smells are
- Explains OOP and functional programming principles and their differences

**Data Management**
- Describes a basic data lifecycle for a product they work on

---

## Maya Chen — evidence log (primary demo user)

Fields map to Evitrace: Source, Competency, Category, Title, Description, Link, Status, Match. Links are placeholders; use `#` or a demo doc, never a real internal URL.

1. **Analytical Thinking** — *Root-caused inconsistent data across service replicas*
   Investigated why a feature behaved differently on some servers. Found that when replicas restarted out of sync, a shared cache became inconsistent, causing users to see stale data. Documented the pattern and the fix.
   Source: Docs · Status: Reviewed · Match: **Yes**

2. **Analytical Thinking** — *Diagnosed a crash that only happened at large data scale*
   A customer with a very high record count hit a crash others couldn't reproduce. Traced it to a number being parsed into a 32-bit type that overflowed past ~2 billion. Switched to 64-bit parsing.
   Source: Ticket · Status: Reviewed · Match: **Yes**

3. **Communication** — *Requested feedback on an incident write-up*
   Posted an investigation summary in the team channel and asked others to review it.
   Source: Chat · Status: Reviewed · Match: **Somewhat**
   Manager note: "Be more affirmative in the request. Try 'I would appreciate your review of this' rather than making it optional."

4. **Software Tooling** — *Maintained the local dev environment setup guide*
   Kept the guide for spinning up a local development environment current, and added a script that automates the slowest manual step.
   Source: Docs · Status: Reviewed · Match: **Yes**

5. **Engineering for User Experience** — *Improved UI consistency on a hack-day project*
   Standardized card layouts, button placement, and colors; added a confirm dialog before delete to prevent accidental data loss; grouped content so users could scan quickly.
   Source: Chat · Status: Reviewed · Match: **Yes**
   Manager note: "Good UX improves how customers see the product. Add a couple of specific before/after examples."

6. **Build & Deployment** — *Resolved build errors during a framework upgrade*
   After a major dependency upgrade, the project stopped compiling. Worked through the errors (type mismatches, moved packages) until the build passed again.
   Source: PR · Status: Reviewed · Match: **Yes**

7. **Organization & Patterns** — *Implemented the Builder pattern by hand when code-gen failed*
   When an annotation processor stopped generating a builder, reviewed existing builders in the codebase and hand-wrote one matching the team's conventions.
   Source: PR · Status: Reviewed · Match: **Yes**

8. **Engineering Quality** — *Wrote unit tests to reproduce and fix a customer bug*
   Reproduced a reported bug with a failing unit test, fixed the code, then added verification and regression tests.
   Source: PR · Status: Reviewed · Match: **Yes**

9. **Environments** — *Fixed an environment-specific failure only seen in production*
   A widget failed on some production instances but not locally. Identified a configuration/scope difference between environments, corrected it, and verified under load.
   Source: Docs · Status: Reviewed · Match: **Yes**
   Manager note: "Strong. Highly effective would be one more example where you both found the root cause and shipped the fix."

10. **Data Management** — *Documented the data lifecycle for the forms product*
    Wrote up how form data is created, stored, retrieved, exported, and deleted, including retention and privacy considerations.
    Source: Docs · Status: Reviewed · Match: **Yes**

11. **Languages & Framework** — *Applied functional programming ideas in validation logic*
    Refactored validation into small pure functions with no side effects, making the logic easier to test and reuse.
    Source: PR · Status: Not reviewed · Match: pending

12. **Build & Deployment** — *Created release automation scripts for the CI pipeline*
    Added scripts that build and publish release candidates, and wrote a short guide for the team.
    Source: PR · Status: Not reviewed · Match: pending (manager note: "add more examples over time")

---

## Diego Santos — evidence log (secondary user)

1. **Analytical Thinking** — *Found the cause of failing tests after a runtime upgrade*
   After upgrading the language runtime, a mocking library broke because it could not access certain internals. Added the needed runtime flags to fix it.
   Source: PR · Status: Reviewed · Match: **Yes**

2. **Engineering Quality** — *Regression-tested the data export feature*
   Verified that exporting records in multiple formats still worked after enhancements, and confirmed core admin flows were intact.
   Source: PR · Status: Reviewed · Match: **Yes**

3. **Communication** — *Raised unclear requirements in sprint planning*
   Flagged ambiguous acceptance criteria during planning and asked clarifying questions that produced better-defined user stories.
   Source: Ticket · Status: Reviewed · Match: **Somewhat**
   Manager note: "Add what specifically was unclear and what changed as a result."

4. **Software Tooling** — *Fixed a local build tool failure*
   Resolved build failures caused by outdated tool versions and a config mismatch.
   Source: PR · Status: Not reviewed · Match: pending

---

## Objectives (SMART) for Maya

1. **Reach Mid-level readiness in Engineering Quality by end of quarter**
   - Specific: raise Engineering Quality from partial to consistent by covering more testing types.
   - Measurable: 4 new evidence items across unit, integration, and regression testing.
   - Achievable: one item every two weeks.
   - Relevant: Engineering Quality is a gap for the next level.
   - Time-bound: end of the current quarter.
   - Success criteria: **Learn** (study integration vs unit testing) · **Demonstrate** (add tests to a real feature) · **Share** (present testing tips to the team).

2. **Strengthen Communication (feedback)**
   - Measurable: 3 evidence items where feedback requests are clear and affirmative.
   - Success criteria: **Learn** (review feedback phrasing) · **Demonstrate** (run two review requests) · **Share** (post a short guide for the team).

---

## Knowledge Hub entries for Maya (challenge → lesson)

1. **Challenge:** Stale data appeared when service replicas restarted out of sync.
   **Lesson:** A shared cache without proper synchronization becomes inconsistent under restarts. Add cache invalidation and a consistency check on rejoin.

2. **Challenge:** A crash appeared only for a customer with very large record counts.
   **Lesson:** Never parse potentially large identifiers into a 32-bit type. Use 64-bit parsing and add a test that simulates large-scale data.

---

## Manager (Priya) actions to perform on camera

1. Open Maya's report, review item 3 (Communication), set match to **Somewhat**, and add the affirmative-feedback note.
2. Review item 9 (Environments), set match to **Yes**, add the "one more root-cause + fix example" note.
3. Approve Objective 1 (move from Pending Approval to In Progress).
4. Post one Team Share update: an idea titled "Log evidence in your 1:1 week, not review week."

---

## Suggested readiness snapshot (what the demo should show)

- **Target level:** Mid (Level 3).
- **Top Strength:** Analytical Thinking (multiple reviewed, matched items).
- **Primary Gap:** Communication (only "Somewhat" items) and part of Engineering Quality (pending items).
- Narrative for the video: "Maya is strong on analysis, but her gap to mid is Communication and broader testing. Now she knows exactly what to work on."

---

## 60-second demo storyboard using this data

1. (0-6s) Hook: show Maya's near-empty self-assessment or a messy fake spreadsheet. "This is how most engineers walk into review season."
2. (6-16s) Open Evitrace dashboard: recent evidence + streak. "Instead, log the work as you go."
3. (16-30s) Add one new evidence item live (use item 5 or a mentoring example). Pick the competency, add title + description, save.
4. (30-42s) Open Promotion Readiness: show Top Strength (Analytical Thinking) and Primary Gap (Communication). "Now you can see exactly where you stand."
5. (42-52s) Switch to manager (Priya): open Maya's report, mark one item, add a note. "And your manager reviews real evidence, not memory."
6. (52-60s) CTA: "Start free at evitrace.vercel.app. Feedback welcome."
