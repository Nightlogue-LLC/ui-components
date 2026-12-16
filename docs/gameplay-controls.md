# Gameplay & Controls (UICOMP-8)

Shared presentation for the accepted Gameplay & Controls r01 direction: per-game preferences,
directional board controls, a gesture demonstration, and the presentation pieces for generated
(auto-marked) X marks. Everything here is **presentation**. The consuming app owns persistence,
capabilities, gameplay rules, verification, history and real gesture handling.

Previews: **Projects / Grim & Glimmer / Feature Expansion** → Game Settings, Directional Controls,
Gesture Demonstration, Auto-marking, Gameplay & Controls (the composed review).

Import from `@nightlogue-llc/ui-components/projects/grim-glimmer` (and its `.css`). The new
styles are pulled in by `grim-glimmer.css`. No new dependencies, tokens or theme hooks.

## What is shared and what is not

| Shared (this package)                                     | App-owned                                             |
| --------------------------------------------------------- | ----------------------------------------------------- |
| Game Settings panel, switches, states, scope/pointer text | Which preferences exist, their defaults, storage      |
| Directional controls UI, edge-stop movement math          | Board, selection state, current tool, applying a mark |
| Selected-cell ring, generated-mark styling + description  | Whether a tent is verified, which marks are generated |
| Gesture demonstration (picture + text, static equivalent) | Real pinch / pan / drag handling, which board zooms   |

Not in the package: production verification, solution lookup, persistence, auto-marking rules,
the neighbour rule, or provenance semantics. The Storybook fixtures that stand in for them live
in `stories/projects/grim-glimmer-expansion/` (`auto-marking-model.ts`, `gameplay-demo.ts`) and
are not exported.

## Game Settings

```ts
const settings = createGameSettings({
  items: [
    { id: 'autoMarkAdjacent', label: 'Auto-mark adjacent cells', description: '…' },
    { id: 'directionalControls', label: 'Directional controls', description: '…' },
  ],
  values: { autoMarkAdjacent: false, directionalControls: false }, // app-owned, both off by default
  gameName: 'Trees & Tents', // scope line: "This game only · Trees & Tents"
  onChange: (id, value) => app.save(id, value), // then settings.update(newState)
  globalSettings: { onOpen: () => app.openSettings() }, // pointer, not a duplicate
});
settings.update({ items, values, status: 'ready' }); // always pass the complete state
```

- `GameSettingItem`: `id`, `label`, `description`, `support?: 'supported' | 'unsupported'`,
  `disabledReason?`, `error?`. Unsupported items are not rendered, so the panel never offers what
  the game cannot do.
- `GameSettingsState`: `items`, `values`, `status?: 'ready' | 'unsupported' | 'error'`, `message?`.
  `ready` with no supported items shows the empty note.
- Controlled: a switch reverts to the app value and calls `onChange`; it changes only when the app
  calls `update`. A failed save therefore leaves the old value, and `error` explains it.
- Accessible: shared `createSwitch` (role `switch`), description linked by `aria-describedby`,
  disabled reason and error linked and announced once, focus survives `update`.
- Global appearance, music, sound and haptic settings are never rendered here; the panel points to
  them (`globalSettings: false` hides the pointer).
- Host it in the existing editorial bottom sheet (`createBottomSheet({ presentation: 'editorial' })`)
  to keep established navigation, focus return and dismissal. `showTitle: false` when the host
  already has the heading.
- `GAME_SETTINGS_MESSAGES` holds the default copy; every string can be overridden for localization.

## Directional controls

```ts
const pad = createDirectionalControls({
  size: 6,
  selection: 7, // row-major, or null before first selection
  tool: { label: 'Place tent', icon: createPuzzleGlyph('star') },
  visible: prefs.directionalControls, // Game Settings preference
  selectionState: 'empty', // optional app-owned readout
  onSelectionChange: (index) => {
    /* app stores it, then pad.update(...) and markBoardSelection(grid, index) */
  },
  onActivate: (index) => app.applyCurrentTool(index),
  onBoundary: (direction) => {},
});
```

- Four arrow buttons around one center button, in a group named "Board selection controls". The
  center button is named `"<tool>, row R, column C"`. A polite status line announces the selected
  cell and any edge ("Top edge").
- Movement stops at the board edge (never wraps, never changes row). Edge arrows are
  `aria-disabled` but stay focusable; `onBoundary` reports the blocked step.
- With `selection: null` the first arrow press selects the first cell; the center button is
  `aria-disabled` with a reason. `activationBlockedReason` does the same for a cell that cannot be
  changed (for example a given piece).
- Arrow keys on the group also move the selection. Targets are 48 px; the layout is a 3 × 3 grid
  that fits 360 px wide screens and any board size (5, 6, 8 and 15 are covered by stories).
- It is not zoom or pan UI. For a zoomed board the app can keep the selected cell on screen with
  `revealBoardCell(view, width, height, size, index)` (pure, clamped, also used by the board's own
  keyboard navigation) and `interactions.setView(...)`.
- Helpers for the app and tests: `moveBoardSelection`, `isBoardEdge`, `boardPosition`,
  `markBoardSelection(grid, index | null)` (visible ring, inside the cell so board edges never clip
  it, plus `aria-current`), `BOARD_DIRECTIONS`.

## Generated marks

`setBoardGeneratedMarks(grid, indices, { description? })` restyles cells the app says hold a
generated mark: a thinner neutral X plus a small diamond badge, and a hidden description
("Generated automatically") linked with `aria-describedby`, so the difference never relies on
colour alone. Pass the full set each time; cells not listed return to the manual look. It creates
no marks and decides no provenance.

## Gesture demonstration

```ts
const demo = createGestureDemonstration({
  gestures: ['spread', 'pinch', 'pan', 'mark'], // only the ones this board supports
  reducedMotion: prefs.reducedMotion,
  animations: prefs.animations,
});
// … append demo.element to the tutorial / How to Play step; demo.dispose() when removed
```

- Two-finger spread, pinch, two-finger move, one-finger marking. Each gesture is always described
  in text; the picture is `aria-hidden`.
- Static start-to-end presentation replaces the animation for the device reduced-motion setting,
  `reducedMotion: true`, `animations: false` or `presentation: 'static'`. A pause/play control is
  shown only while animating.
- Small boards pass `gestures: ['mark']` so no zoom instruction is shown where zoom does not exist.
- Copy is overridable per gesture (`copy`). This is instruction only; real gestures stay in
  `createBoardInteractions` (app-owned).

## Intended app integration

1. Read preferences from app storage; build `items` from the game's capability answer.
2. Render Game Settings in the editorial sheet; on `onChange`, persist, then `update` with the new
   state (or an `error` and the old value).
3. When the directional preference is on, create the controls under the board, keep `selection`
   in app state, call `markBoardSelection` after each change, and apply the current tool in
   `onActivate` through the same code path as a tap.
4. When the auto-mark preference is on, derive generated marks in the app and show them with
   `setBoardGeneratedMarks`. Group each tent and its generated marks into one history entry so
   Undo/Redo move them together (the Storybook model shows one way to do this).
5. Put `createGestureDemonstration` in the existing tutorial / How to Play step.

## Open items for founder review

- **Auto-mark semantics are not final.** Which tents count as "verified", which neighbours get
  marks, and how a manual mark under a generated one is adopted are illustrative in Storybook only.
- **Overlap with global "Auto-fill assistance".** `createAppSettings` already has a global switch
  ("Mark obvious exclusions automatically when supported"). The per-game "Auto-mark adjacent
  cells" is conceptually close. This work leaves the global one untouched; GG-32 should decide
  whether they stay separate, nest, or merge.
- **Physical-device validation** (real two-finger gestures, haptics, Android WebView) is not part of
  this package; Storybook was exercised with emulated touch in Chromium only.
- Story play tests are not run in CI (the repository's CI runs unit tests and builds Storybook).
  Escape-to-close for native dialogs cannot be driven by the synthetic events used in play tests,
  so those stories close the sheet with its Close button.
