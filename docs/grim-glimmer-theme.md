# Arcanthology theme (`moonlit-oxblood`)

> **Renamed:** the product formerly named Grim & Glimmer is **Arcanthology** (approved 2026-12-17). Theme ID, import paths, CSS classes and story IDs keep their original names for compatibility. The palette history below is retained as recorded.

> **Approved direction:** **deep plum in dark mode, warm cream in light mode**, with antique-gold accents and the typography roles described under [Typography](#typography). The decision applies to the live `grim-glimmer` theme, not only the Storybook concept gallery.

## Viewing it

Run `npm run storybook` and open **Projects / Arcanthology / V3 / Foundations** (and **Projects / Arcanthology / Brand Identity** for the wordmark and type) to inspect real themed components side by side. **Projects / Grim & Glimmer / Reference Gallery** retains the earlier mock comparison sheet and bottom navigation as a separate composition study.

## Using it

```ts
import '@nightlogue-llc/ui-components/styles.css';
import '@nightlogue-llc/ui-components/themes/moonlit-oxblood.css';
import { applyTheme } from '@nightlogue-llc/ui-components';

applyTheme(document.documentElement, 'grim-glimmer', 'dark'); // 'dark' = plum, 'light' = cream
```

## Approved semantic palette

| Token            | Light (cream) | Dark (plum) |
| ---------------- | ------------- | ----------- |
| Background       | `#FAF5EC`     | `#261624`   |
| Surface          | `#FFFDF9`     | `#382536`   |
| Hover surface    | `#EEE7DE`     | `#4B3348`   |
| Text             | `#211720`     | `#F6E9DA`   |
| Border           | `#827369`     | `#A99AA4`   |
| Accent           | `#916B34`     | `#D6B279`   |
| Accent hover     | `#805D2B`     | `#E3C796`   |
| Accent active    | `#6F4F23`     | `#C39A60`   |
| Text on accent   | `#FFFFFF`     | `#261624`   |
| Focus ring       | `#80602F`     | `#F0D29B`   |
| Disabled surface | `#E7DFD7`     | `#503D4C`   |
| Disabled text    | `#71666F`     | `#C4B2BF`   |

The light-mode action gold and the semantic borders are deliberately adjusted from the illustrative reference colors. The token contract enforces **4.5:1 for functional text** and **3:1 for control outlines, accent fills and focus indicators** on the relevant backgrounds, via `tests/contrast.test.ts`.

The existing tactile Button, TactileTile, RecessedSlot and EditorialCallout use palette-specific gradients, shadows and gold selection states. Geometry and accessibility behaviors remain unchanged. Neutral/shared themes remain untouched.

The reference gallery's four-item bottom navigation is an earlier visual study. The approved main shell now uses Collection, Achievements and Settings; Journal is excluded. Gameplay keeps its separate header with no bottom bar. Clue gutters are available through createCluedBoard.

## Typography

**Current (Arcanthology, approved 2026-12-17, UICOMP-22): wordmark and headings in Boska 500, body and functional text in Red Hat Display 400.** The previous Cormorant/Inter system is retired; it remains in Git history and in historical review docs.

Fonts are **theme assets**: the files, licenses and `@font-face` rules live with the `moonlit-oxblood` theme (`src/themes/moonlit-oxblood/fonts/`, see its [README](../src/themes/moonlit-oxblood/fonts/README.md)). The neutral theme and shared components are untouched; components read **semantic role tokens** and never name a font.

| Role    | Typeface             | Weight loaded | Used for                                                                 |
| ------- | -------------------- | ------------- | ------------------------------------------------------------------------ |
| display | Boska (`'GG Boska'`) | 500           | Puzzle titles: collection cards, individual puzzle names                 |
| heading | Boska (`'GG Boska'`) | 500           | Screen headings, section titles, modal headings, success messages        |
| label   | Red Hat Display      | 600           | Small uppercase labels and category headings                             |
| ui      | Red Hat Display      | 400, 600      | Body text, buttons, navigation, selectors, instructions, settings, clues |

`--nl-font-weight-heading` and `--nl-font-weight-heading-soft` are both 500: Boska is approved at one weight, so the "soft" heading differs by size and context only. Red Hat Display 600 is the one added functional weight; it carries the existing emphasis role (`--nl-font-weight-medium`) and labels, which used Inter 600 and Cormorant SC 600, so no fake bold is synthesized.

### Tokens

Unchanged contract. All optional (listed in `optionalThemeTokens`, `src/tokens/contract.ts`); components read them with a use-site fallback, e.g. `var(--nl-font-family-heading, var(--nl-font-family))`.

| Group            | Tokens                                                                                                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Families         | `--nl-font-family` (ui), `--nl-font-family-display`, `--nl-font-family-heading`, `--nl-font-family-label`                                                                                                 |
| Weights          | `--nl-font-weight-display` (500), `--nl-font-weight-heading` (500), `--nl-font-weight-heading-soft` (500), `--nl-font-weight-label` (600), plus the existing `--nl-font-weight-medium` (600, ui emphasis) |
| Responsive scale | `--nl-font-size-display-lg`, `-display-md`, `-heading-lg`, `-heading-md`, `-heading-sm`, `-label` (unchanged)                                                                                             |
| Rhythm           | `--nl-line-height-display` (1.3), `--nl-line-height-heading` (1.25), `--nl-letter-spacing-label` (0.14em) (unchanged)                                                                                     |

**Line heights still never clip.** Boska's ascent/descent box is 1.21em and every Latin glyph's ink stays inside it (highest 0.955em, lowest −0.240em), so 1.25 and 1.3 leave room under `overflow: hidden` and `line-clamp`. Red Hat Display's ink also stays within its own ascent/descent.

### Files, licensing and loading

- **Red Hat Display** 400 and 600: two original WOFF2 files from the founder's canonical folder, unmodified, **SIL OFL 1.1** (`OFL-red-hat-display.txt`). Hashes and provenance are in the fonts README; a test checks them. Exported with the theme as `@nightlogue-llc/ui-components/theme-assets/moonlit-oxblood/fonts/*`.
- **Boska** 500 is under the **ITF Free Font License 2.0**, which forbids making the font available through a public repository or server and forbids subsetting or conversion. **Boska is never in the npm package.** The theme maps display and heading to `'GG Boska', serif` and each consumer declares the face: the app ships the original `Boska-Medium.woff2` and its license (GG-52), and Storybook serves the original file committed at `.storybook/static/fonts/` (outside `src/`, so never packaged), protected by Cloudflare Access in the hosted build. Keep that file only while the repository is private. A test fails if a Boska file appears anywhere else or a `GG Boska` `@font-face` enters library CSS, and the Storybook build check fails if Boska appears anywhere but `fonts/Boska-Medium.woff2`.
- Without the Boska face (for example a build where `.storybook/static/fonts/Boska-Medium.woff2` is not yet committed), headings show the generic serif. No lookalike face is substituted.
- **Local only.** Relative URLs, no network fonts, no `@import` (tested). `font-display: swap`.
- **Light/dark:** typography does not change by mode.
- **Limits:** Red Hat Display covers Latin, Latin-1 and Latin Extended-A. No italics are loaded; do not use italic styles in this theme.

### The wordmark

The Arcanthology wordmark is `createWordmark()` in `projects/grim-glimmer` (see [grim-glimmer-integration.md](grim-glimmer-integration.md#wordmark)). It is outlined vector artwork in `currentColor`, generated from Boska 500 (name) and Red Hat Display 400 ("Puzzle Collection" subline) by `scripts/brand/generate-arcanthology-wordmark.py`, so it needs no font at runtime. The FFL permits wordmarks made with the font. Standalone light and dark SVGs are in `src/projects/grim-glimmer/assets/arcanthology-{wordmark,lockup}-{light,dark}.svg`. The superseded Grim & Glimmer PNG wordmarks are archived in `stories/projects/grim-glimmer/assets/archive/`.

No formal trademark clearance has been performed; this covers private development only.

## Optional theme hooks

All the typography tokens above, `--nl-shadow-card` and `--nl-shadow-dialog` are **optional**: listed in `optionalThemeTokens` (`src/tokens/contract.ts`), not required of other themes. Components must read them with a fallback (`var(--nl-shadow-card, none)`), which a test enforces. That keeps the `neutral` theme (and any future theme) rendering exactly as before.

## Remaining review

- Review the applied cream/plum theme on the actual gameplay composition and dialogs.
- The Storybook reference gallery is not a full implementation specification. Puzzle logic and navigation are outside this palette change.
