# UICOMP-22 evidence: Arcanthology wordmark and typography in Storybook

Captured 2026-12-18 in a cloud container with Chromium/Playwright (deviceScaleFactor 2). **Simulated browser viewports only; no physical phone was used.** Raw results: `browser-results.json` and `computed-fonts.txt`. Capture script: `capture-evidence.cjs`.

## Two builds were checked

> **Mechanism since changed.** These captures used a git-ignored `.private-fonts/` folder, which has been removed. Storybook now serves Boska from the committed `.storybook/static/fonts/Boska-Medium.woff2` at `/fonts/Boska-Medium.woff2` (see `.storybook/main.ts`). The results below are kept as captured.

| Build       | How it was made                                                                        | Boska                                                                                      |
| ----------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **private** | `npx storybook build` locally, with a licensed copy at `.private-fonts/` (git-ignored) | Loaded: `GET /private-fonts/Boska-Medium.woff2 → 200`, FontFace `GG Boska 500` = `loaded`  |
| **ci**      | `CI=1 npm run build-storybook`, the same as GitHub CI and the Git-built Vercel preview | Not present (license): no request, no `GG Boska` FontFace; headings use the serif fallback |

Both builds load only local fonts: `RedHatDisplay-Regular` and `RedHatDisplay-SemiBold` from `/assets/` (HTTP 200). No font is requested from any network host.

Computed styles on the Brand Identity story at 390px (`computed-fonts.txt`):

| Element                                 | Computed `font-family` and weight      |
| --------------------------------------- | -------------------------------------- |
| Heading (`nl-grim-glimmer-heading--lg`) | `"GG Boska", serif` 500                |
| Body                                    | `"GG Red Hat Display", sans-serif` 400 |
| Small label (`nl-grim-glimmer-eyebrow`) | `"GG Red Hat Display", sans-serif` 600 |

Note: `document.fonts.check()` returns `true` even when no `GG Boska` face is declared (it then reports system fonts as available). The Brand Identity story therefore checks the actual FontFace entries and their `loaded` status, not `check()`.

## Screenshots (360×780 and 390×844, light and dark)

| Screen                       | Story                                                           | Files                                              |
| ---------------------------- | --------------------------------------------------------------- | -------------------------------------------------- |
| Wordmark, lockup, typography | Projects / Arcanthology / Brand Identity / Overview             | `private-brand-*.png`, `ci-brand-*.png` (fallback) |
| Home (V4)                    | Projects / Arcanthology / V4 / Home / HomeScreen / Playground   | `private-home-v4-*.png`                            |
| Collection home with lockup  | Projects / Arcanthology / V3 / App Settings → Collection tab    | `private-collection-home-*-light-and-dark.png`     |
| Settings (V4)                | Projects / Arcanthology / V4 / Settings / Settings / Playground | `private-settings-v4-*.png`                        |
| Representative game screen   | Projects / Arcanthology / V3 / Gameplay / Game Screen           | `private-game-v3-*-light-and-dark.png`             |

The collection and gameplay stories always show light and dark stacked, so they have one full-page capture per width.

## Results

- **Overflow:** no horizontal overflow in any capture.
- **Accessibility:** axe-core WCAG 2 A/AA and 2.1 AA, run on `#storybook-root` in every capture: **0 violations**. Scoped automated evidence, not an accessibility certification.
- **Accessible names:** the wordmark is one `role="img"` named "Arcanthology — Puzzle Collection" (lockup) or "Arcanthology"; the game navigation is "Arcanthology navigation". No visible text or `aria-label` in these captures contains the former name.
- **Wordmark scaling:** rendered width/height equals the source viewBox ratio within 0.001 at every size measured (120px to 342px wide), so the type is never stretched or squeezed.
- **Errors:** no page errors.
- **Story IDs:** all 475 story/docs IDs from `main` (4039d9d) still exist after the retitle; 3 Brand Identity entries were added. No sidebar title uses the former name.

## Limits

- Simulated viewports in headless Chromium on Linux, not a phone.
- The SSO-protected Vercel branch preview is built from Git, so it shows the **ci** state: correct wordmark (vector outlines), Red Hat Display text, and **serif-fallback headings**. At capture time, real Boska headings were visible only in the local private build. Boska is now served from `.storybook/static/fonts/` once the file is committed, with the hosted build behind Cloudflare Access.
- Rendering of headings in real Boska on Android WebView is GG-52 acceptance work.

## Committed Storybook font path (2026-12-18)

Built with `npm run build-storybook && node scripts/prepare-storybook-cloudflare.mjs` and served from `storybook-static/` at the site root (Python static server, 390×844, headless Chromium, simulated).

| Screenshot                                | `.storybook/static/fonts/Boska-Medium.woff2` | Result                                                                                                       |
| ----------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `storybook-static-boska-brand-390.png`    | present (temporary, not committed)           | `GET /fonts/Boska-Medium.woff2 → 200`, FontFace `GG Boska 500` = `loaded`, specimen headings render in Boska |
| `storybook-static-fallback-brand-390.png` | absent                                       | No Boska request or face; headings use the serif fallback. No page errors in either build                    |

This is a local static server, not the Cloudflare Worker. Access and the hosted checks are still the owner's steps in `docs/storybook-cloudflare.md`.
