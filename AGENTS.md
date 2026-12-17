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

This is the framework-independent component library, not the consuming app. Preserve public exports, CSS tokens, import paths, package contents, and consumer pins. Preserve protected previews and approved product themes. No legacy workflow or bot receipt is an active requirement; historical instructions remain in Git history.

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

Independent Codex review does not replace owner approval and merge.
