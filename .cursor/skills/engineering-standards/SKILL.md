---
name: engineering-standards
description: >-
  Evitrace engineering, UI, security, testing, and code-quality standards.
  Use when writing code, fixing bugs, reviewing changes, designing UI,
  writing commits or Markdown, or making technical decisions in this project.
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
