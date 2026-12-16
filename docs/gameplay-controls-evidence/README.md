# Gameplay & Controls: browser evidence (UICOMP-8)

Captured from the static Storybook build of the validated tree, in Chromium via Playwright with
touch emulation. Moonlit Oxblood, light and dark, at 360 and 390 px wide.

| File prefix                 | Story (Projects / Grim & Glimmer / Feature Expansion)       |
| --------------------------- | ----------------------------------------------------------- |
| `gameplay-on-*`             | Gameplay & Controls, Both preferences on (6 × 6)            |
| `gameplay-dense15-*`        | Gameplay & Controls, Dense 15 (full board at base zoom)     |
| `gameplay-dense15-zoomed-*` | Gameplay & Controls, Dense 15 zoomed (1.8×, ring in view)   |
| `gameplay-settings-*`       | Gameplay & Controls, Settings open (editorial bottom sheet) |
| `dir-play-*`                | Directional Controls, Playground                            |
| `gs-states-*`               | Game Settings, All states                                   |
| `gesture-static-*`          | Gesture Demonstration, Static                               |
| `automark-on-*`             | Auto-marking, Auto mark on (a verified tent already placed) |

`browser-results.json` records the headless run of all 64 new stories (0 failing, no console or
page errors), zero horizontal overflow at both widths, and the axe-core scan (WCAG 2 A/AA and
best practice, light and dark, 11 stories). Remaining axe notes are page-level only: the story page
has no `main` landmark, and the All-states gallery shows identical Game Settings panels together.

Also checked in the browser, without saved images: 200% text size (single column, no clipped
text), reduced motion (`prefers-reduced-motion: reduce` gives the static gesture presentation and
no running animations), and keyboard use of the directional controls.

Not covered: physical devices, real two-finger gestures, Android WebView, screen readers.
Storybook play tests are not part of CI; they were run by hand against this build.
