# AGENTS.md

## Linear scope and routing

- Use one Linear Task or Bug per coding run. Epics and User Stories are planning records, not coding assignments.
- A mobile handoff can be just the ticket URL or ID plus the repository. Fetch the ticket before editing and confirm Goal, Context / Why, In Scope, Non-Goals (Do Not Touch), Verification / Acceptance Criteria, dependencies, and applicable authorization. If you cannot access it, stop and say so.
- `Todo` means the spec needs work. `Ready for Agent` means the ticket is specified, not automatically authorized. `agent:codex` and `agent:claude` are routing labels, not permission or dispatch triggers. Use at most one. If scope conflicts or a material choice is unresolved, report the exact blocker and flag `needs:human-decision`. Resolve routine in-scope implementation details without asking.
- Check for duplicate active work. Mark `In Progress` once the branch and PR are linked; use `In Review` after required PR checks and applicable independent review pass. Do not bypass local checks to open a PR early.

## Git and permissions

- Never commit directly to `main`. Use `<ISSUE-ID>-<short-kebab-slug>` and one PR per ticket. Keep changes within scope; no unrelated refactors, formatting, or dependency updates.
- Do not edit secrets, `.env*`, CI/CD workflows, database migrations, or lockfiles unless expressly in scope and any applicable approval has been obtained. Never expose credentials or real customer data.
- Use ordinary authorized local development or approved hosted routes. No Relay/Conductor or tracker-driven authorization bypass. Do not change protections, spend money, deploy publicly, sign releases, or perform destructive or irreversible actions without founder authorization.
- The founder controls merges and final acceptance. Do not auto-merge or bypass branch protection.

## Verification and PR handoff

- Before opening the PR, run all ticket commands, the repository formatter/check when configured, and any required repository checks. Use the repository defaults below if the ticket omits commands. Report exact commands and real outcomes. For any failure or unrun check include the exact error or blocker; never present incomplete evidence as green.
- For UI changes include the required screenshot or manual QA evidence. Distinguish simulated from actual device testing.
- Title the PR `[<ISSUE-ID>] <Concise outcome>`. Use the [PR template](.github/pull_request_template.md) for the Linear link, changes, verification, and open decisions. Preserve exact-head independent review requirements wherever applicable.

## UI Components safeguards and checks

This is the framework-independent component library, not the consuming app. Preserve public exports, CSS tokens, import paths, package contents, and consumer pins. Preserve protected previews and approved product themes. Legacy workflows and historical bot receipts are not active requirements; historical instructions remain in Git history. The exact-head P0–P2 independent review receipt in Code review standards is required.

Default check: `npm run check`. It runs lint, formatting, types, tests, build, package compatibility and the Storybook build. Run the repo formatter on changed files first. Browser-inspect Storybook changes when required by the ticket. Keep exact-head independent review and respect existing review holds and retry budgets.

### Consumer compatibility

Check exported component types, `create*` and `update*` contracts, and
built package paths for accidental breaking changes. Changes to shared UI
must not silently break a consuming game or require a new dependency.

### Attribute state and accessibility

For DOM component updates, verify added optional properties handle both
initial rendering and updates, including removal of stale attributes.
Preserve accessible names, semantic elements, and keyboard behavior.
For Badge, keep the label as the meaningful content and tone as visual
emphasis. An optional DOM `id` must remain optional and not change tone
or label behavior.

### Theme and import boundaries

Shared components must use theme contract tokens, not embed a project-specific
palette. Project compositions may consume shared components, but shared
components must not import from project-specific folders. Check that
CSS remains scoped when themes coexist.

### Review evidence

Compare the claimed changes and tests in the PR description against the actual
diff, CI, and issue acceptance criteria. A generic or missing description is
a review hold, not an approval. Report substantive correctness, security,
accessibility, or compatibility defects with locations and consequences;
verify formatting and mechanical checks before opening the PR.

Independent review does not replace owner approval and merge.

## Independent review loop

The implementing agent owns review; the owner must not trigger, relay or routinely monitor it.

1. Open one scoped PR for the authorized Linear Task/Bug after running the ticket checks, configured formatter, lint, types, tests and build as applicable. Record exact outcomes; keep incomplete or unverified work draft. No unauthorized builds, workflows, spend or signing.
2. Wait for required green PR checks. For Claude-authored changes, post the explicit P0–P2 review request in Code review standards below; for Codex-authored changes, obtain an authorized reviewer from a different vendor. Verify the review actually starts. Self-review or another same-vendor session is not independent.
3. Monitor checks and review yourself; schedule a bounded follow-up if interrupted, or explicitly report the paused loop. After every push, recheck CI and request review of the exact new head. Fix legitimate in-scope findings and respond with evidence to disagreements.
4. PASS requires required checks and completed exact-head independent review, with every blocking finding resolved or explicitly accepted by the owner. Record the SHA, receipt, actual checks, unverified scope and next action on PR and Linear; move to In Review only once applicable engineering gates pass. Source review does not equal device, product or release acceptance. Only the owner merges.
5. Stop on material scope/product decisions, missing review response after bounded follow-up, identical substantive findings across two reviewed repair revisions, or three unsuccessful review rounds. Respect stricter repository limits and holds; don't reset the budget on push. No silent downgrades, weakened tests, unnecessary retries or auto-merge.

## Code review standards

Review the actual base-to-head diff, relevant callers/tests, ticket and controlling product requirements, not only the PR summary or green CI. Limit findings to changed or newly affected behavior.

- Correctness and regressions: invariants, inputs, boundaries, state, failure paths, races/idempotency and observable acceptance.
- Data integrity and practical security: save/upgrade compatibility, privacy, authorization, credentials, data loss and unsafe network/file behavior where applicable.
- UX/accessibility: actual changed flows, empty/error states, touch/keyboard/focus, labels, narrow screen and largest text; compare required visual evidence with approved design and past findings. Browser/source inspection is not Android acceptance.
- Test quality and maintainability: meaningful positive/negative assertions, deterministic fixtures, compatibility, no weakened tests, needless dependencies or unrelated refactors.
- Findings: exact file/line, concrete trigger/evidence, consequence, severity and correction direction. P0 critical, P1 high, P2 real scoped defect with user impact; all block unless resolved or explicitly accepted. P3 specific nonblocking improvement; defer with rationale. Never inflate taste or speculative concerns. Missing verification is NOT VERIFIED, not proof of a defect or a pass.
- Every review request and every re-review must explicitly ask the independent reviewer to actively look for and report all supported P0, P1 and P2 findings in changed and newly affected behavior, including accessibility, error paths, boundary cases and regressions. Do not only recheck earlier findings or restrict reviews to P0/P1. For GitHub Codex use: `@codex review — Review the exact current head against its base and linked ticket. Actively look for and report every actionable P0, P1 and P2 finding in changed and newly affected behavior, including accessibility, error paths, boundary cases and regressions. Report explicit severity counts, reviewed scope with concrete evidence, checks run and unchecked areas. Include P3 suggestions separately, if any.` Apply equivalent wording to other reviewers.
- A clean review is an exact-head receipt, not a generic “no major issues” statement: explicitly report `P0: 0 | P1: 0 | P2: 0`, reviewed diff/callers/acceptance checks with brief concrete evidence, any P3 suggestions (or none), and anything not checked. Count findings by severity; owner-accepted exceptions are not zero findings: preserve the original counts and link the disposition. Distinguish resolved findings from a genuinely clean review, and never infer zero from silence, stale reviews, generic praise or an unavailable check. If the reviewer cannot produce a complete receipt, record NOT VERIFIED and obtain an exact-head supplemental response from the independent reviewer within the existing bounded review loop; that request counts toward the same budget. Only transcribe or link reviewer-authored evidence. NOT VERIFIED cannot satisfy the PASS gate. Source-only clearance must be labeled as such; do not imply runtime/device acceptance.
- Report severity-ranked findings first, then exact head, PASS/FAIL/NOT VERIFIED, commands run, results, limitations and next action. A review-only assignment never edits code.

See the [Nightlogue Code Review Standard](https://github.com/Nightlogue-LLC/.github/blob/main/docs/code-review-standard.md) for detail. Apply these local rules even if the link is inaccessible. Post verification/handoffs on the relevant Linear issue with the team's established routing tags, exact commit, outcome, unchecked items and next step.
