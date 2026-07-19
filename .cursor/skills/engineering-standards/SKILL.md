---
name: engineering-standards
description: >-
  Evitrace engineering, UI, security, testing, documentation, and code-quality
  standards. Use when writing code, fixing bugs, reviewing changes, designing UI,
  shipping features, changing database schema, writing commits or Markdown,
  or making technical decisions in this project.
---

# Engineering Standards

Apply these standards whenever working in the Evitrace codebase.

## General Guidelines

- Never Use the em dash "__". Use plain dash "_" instead
- When writing commit messages, NEVER auto-add your name as co-author
- Never manually modify CHANGELOG.md files or any files that are marked as auto-generated
- When writing or substantially editing long Markdown files, put each full sentence on its own line.
- Preserve normal Markdown structure, but avoid wrapping multiple sentences onto one physical line.
- When making technical decisions, do not give much weight to development cost. Instead, prefer quality, simplicity, robustness, scalability, and long term maintainability.
- When doing bug fixes, always start with reproducing the bug in an E2E setting as closely aligned with how an end user would experience it as possible. This makes sure you find the real problem so your fix will actually solve it.
- When end-to-end testing a product, be picky about the UI you see and be obsessed with pixel perfection.
- If something clearly looks off, even if it is not directly related to what you are doing, try to get it fixed along.
- Apply that same high standard to engineering excellence: lint, test failures, and test flakiness. If you see one, even if it is not caused by what you are working on right now, still get it fixed.

## Documentation (README)

Always update `README.md` for any major changes, feature addition, change in functionality, or database change.

Treat the README as part of the deliverable, not a follow-up task.

Update it in the same change set when you:

- Add or remove a user-facing feature or major UI surface
- Change existing product behaviour or access rules in a meaningful way
- Add, rename, drop, or materially alter database tables, columns, RLS policies, SQL helpers, or storage buckets
- Add routes, settings areas, integrations, or extension capabilities that belong in product docs
- Change setup, env vars, migrations, or developer workflow

When updating:

1. Read the current `README.md` sections that cover the affected area (Features, Project Structure, Database Schema, Getting Started, etc.).
2. Bring Overview / Features / Schema / Structure into sync with what shipped.
3. Prefer precise, current wording over marketing fluff; remove stale claims.
4. Keep `src/routes/README.md` aligned when route conventions or primary app routes change.
5. Do not skip the README update because the code change was "mostly backend" or "obvious from the diff".

Skip only for pure refactors, typo/lint-only edits, or tests that do not change product or database behaviour.

## UI

When designing UI always ensure that the new design has consistent look and feel with existing design, and try to mimic the Atlassian Design System (ADS) and ensure

## Code quality

- Implementations are simple and easy to follow — prefer straightforward, readable code over clever or complex abstractions.
- Code follows project coding standards.
- Functions are appropriately sized and focused.
- Variable and function names are descriptive.
- No code duplication.
- Dead code is removed.
- Comments are meaningful, not obvious restatements of the code.

## Logic & correctness

- Logic is correct and handles edge cases.
- Proper error handling (no swallowed errors).
- Boundary conditions are handled.
- Null/undefined checks where needed.
- Async/await patterns are correct (promises awaited, errors caught).

## Security

- No hardcoded secrets or credentials.
- Input validation is present for external input.
- No SQL injection vulnerabilities (use parameterised/bound queries).
- No XSS vulnerabilities.
- Authentication/authorization checks are in place and fail closed.
- All backend code (resolvers, web triggers, async/queue consumers, and any other invocable endpoints) MUST authenticate the caller. There must be no unauthenticated entry point that an attacker could intercept or invoke directly to reach backend logic or data. Verify the caller's identity and permissions before performing any operation or returning data.
- Sensitive data and PII are not logged.

## Performance

- No obvious performance issues.
- No unnecessary loops or iterations.
- Database queries are optimised (avoid N+1, fetch only what is needed).
- Memoisation used where appropriate.
- No memory leaks.

## Testing

- Tests are included for new code (under src/tests/** and the front-end suites for UI changes).
- Tests cover edge cases.
- Tests are meaningful, not written purely for coverage.

## TypeScript / JavaScript specific

- Types are properly defined.
- No any types unless justified.
- Interfaces are used appropriately.
- Proper use of async/await.
- Use arrow functions for module-level functions — match existing helpers (`export const fn = async (...) =>`, const fn = (...) =>`). Do not use `function declarations or export function unless hoisting is required (rare in this codebase). When converting to arrows, define helpers before callers (`const` is not hoisted).
