import {
  createBottomSheet,
  destroyBottomSheet,
} from '../../../src/components/bottom-sheet/index.js';
import { createButton } from '../../../src/components/button/index.js';
import { openDialog, closeDialog, getDialogBody } from '../../../src/components/dialog/index.js';
import { createIcon } from '../../../src/components/icon/index.js';
import { createIconButton, updateIconButton } from '../../../src/components/icon-button/index.js';
import {
  createBoardInteractions,
  createCluedBoard,
  createDirectionalControls,
  createGameSettings,
  createGameToolToggle,
  createGestureDemonstration,
  createPuzzleGlyph,
  markBoardSelection,
  revealBoardCell,
  setBoardGeneratedMarks,
  updateBoard,
  updateGameToolToggle,
  type BoardCellState,
  type GameMarkMode,
  type GameSettingItem,
  type GameSettingsState,
  type GestureId,
} from '../../../src/projects/grim-glimmer/index.js';
import { overlayHost } from '../grim-glimmer-v4/overlay-primitives.js';
import { el } from '../../lib/dom.js';
import {
  AutoMarkingModel,
  autoMarkFixture,
  type DerivedCell,
  type MarkTool,
} from './auto-marking-model.js';
import '../grim-glimmer-v4/board.css';
import './gameplay-demo.css';

/**
 * Storybook-only composition of the shared Gameplay & Controls components. Every board mark,
 * "verified" tent, clue and message below is illustrative fixture data: there is no puzzle,
 * verifier, solver, persistence or production auto-marking rule here. The shared components are
 * the library exports under review; this file is the stand-in for the app that owns them.
 */
export type DemoSize = 5 | 6 | 8 | 15;
export const SETTING_IDS = { autoMark: 'autoMarkAdjacent', directional: 'directionalControls' };
export const SETTINGS_ITEMS: readonly GameSettingItem[] = [
  {
    id: SETTING_IDS.autoMark,
    label: 'Auto-mark adjacent cells',
    description:
      'Fixture copy: marks the cells around a verified tent with X. Generated marks look different from yours and go away if you remove the tent.',
  },
  {
    id: SETTING_IDS.directional,
    label: 'Directional controls',
    description:
      'Shows arrow buttons under the board so you can move a selected cell and place marks without tapping it.',
  },
];

export interface GameplayDemoOptions {
  size?: DemoSize;
  /** Initial values of the two preferences. Both default off. */
  autoMark?: boolean;
  directionalControls?: boolean;
  tool?: GameMarkMode;
  reducedMotion?: boolean;
  /** Open the Game Settings sheet when mounted (for review captures). */
  settingsOpen?: boolean;
  /** Start a 15×15 board zoomed to this scale (1 to 1.8, the supported range). */
  zoom?: number;
  /** Tents to place before the first render, as 1-based [row, column] pairs. Review scenarios. */
  placeTents?: readonly (readonly [number, number])[];
  /** Show the Game Settings and How to Play buttons. Default true. */
  chrome?: boolean;
  /** Show the numbered walkthrough. Default false. */
  guide?: boolean;
  onEvent?: (name: string, detail?: string) => void;
}

const LABELS: Partial<Record<BoardCellState, string>> = {
  empty: 'empty',
  fixed: 'given tree',
  placed: 'tent, verified',
  tentative: 'tent, not verified',
  excluded: 'X mark',
};
const toBoardState = (cell: DerivedCell): BoardCellState =>
  cell.kind === 'given'
    ? 'fixed'
    : cell.kind === 'tent'
      ? cell.verified
        ? 'placed'
        : 'tentative'
      : cell.kind === 'mark'
        ? 'excluded'
        : 'empty';
const describeCell = (cell: DerivedCell) =>
  cell.kind === 'given'
    ? 'given tree'
    : cell.kind === 'tent'
      ? cell.verified
        ? 'tent, verified'
        : 'tent, not verified'
      : cell.kind === 'mark'
        ? cell.provenance === 'generated'
          ? 'generated X mark'
          : cell.provenance === 'both'
            ? 'X mark, also generated'
            : 'X mark'
        : 'empty';

class DemoHost extends HTMLElement {
  connect?: () => void;
  disconnect?: () => void;
  connectedCallback() {
    this.connect?.();
  }
  disconnectedCallback() {
    this.disconnect?.();
  }
}
if (!customElements.get('gg-expansion-gameplay-host'))
  customElements.define('gg-expansion-gameplay-host', DemoHost);

export interface DemoBoard {
  root: HTMLElement;
  grid: HTMLElement;
  frame: HTMLElement;
}
/** The accepted editorial clued board with neutral, illustrative clues. */
export function createDemoBoard(size: DemoSize, cells: readonly BoardCellState[]): DemoBoard {
  const clues = Array.from({ length: size }, (_, i) => (i === 0 ? 0 : (i % 3) + 1));
  const root = createCluedBoard({
    presentation: 'editorial',
    label: 'Illustrative fixture board, not a playable puzzle',
    size,
    mode: 'interactive',
    cells,
    rowClues: clues,
    columnClues: clues,
    stateLabels: LABELS,
  });
  root.classList.add('gg-v4-board-card', 'nl-grim-glimmer-v4', 'gg-v4-scope');
  root.dataset.palette = 'current';
  root.dataset.size = String(size);
  root.dataset.framed = 'false';
  root.dataset.glow = 'true';
  return {
    root,
    grid: root.querySelector<HTMLElement>('.nl-grim-glimmer-board')!,
    frame: root.querySelector<HTMLElement>('.gg-v4-grid-frame')!,
  };
}

type Host = HTMLElement & { cleanup?: () => void };
const GUIDE = [
  'Open Game Settings and switch on Auto-mark adjacent cells and Directional controls.',
  'Use the arrows to select row 2, column 2, then press the center button to place a tent.',
  'Move to row 2, column 4 and place a second tent. Both tents share the marks in column 3.',
  'Remove the first tent: only marks that depended on it disappear; your own marks stay.',
  'Undo and Redo move a tent and all of its generated marks together.',
];

/** The composed demonstration: board, tools, history, Game Settings and directional controls. */
export function createGameplayDemo(options: GameplayDemoOptions = {}): Host {
  const size = options.size ?? 6;
  const fixture = autoMarkFixture(size);
  const model = new AutoMarkingModel(fixture, options.autoMark === true);
  const settings = {
    [SETTING_IDS.autoMark]: options.autoMark === true,
    [SETTING_IDS.directional]: options.directionalControls === true,
  };
  for (const [row, column] of options.placeTents ?? [])
    model.apply([(row - 1) * size + (column - 1)], 'tent');
  let tool: GameMarkMode = options.tool ?? 'tent';
  let selection: number | null = options.directionalControls ? firstFree() : null;
  let message = options.placeTents?.length
    ? `Scenario ready: ${options.placeTents.length} tent${options.placeTents.length === 1 ? '' : 's'} placed.`
    : 'No moves yet.';
  const emit = (name: string, detail?: string) => options.onEvent?.(name, detail);

  const root = overlayHost() as Host;
  root.classList.add('gg-expansion-gameplay');
  root.dataset.reducedMotion = String(options.reducedMotion === true);
  const host = document.createElement('gg-expansion-gameplay-host') as DemoHost;
  host.className = 'gg-expansion-gameplay__host';
  root.append(host);

  const demo = createDemoBoard(size, model.cells().map(toBoardState));
  const status = el('p', { className: 'gg-expansion-gameplay__status' });
  status.setAttribute('role', 'status');
  const history = el('p', { className: 'gg-expansion-gameplay__history' });

  // --- Tools and history use the existing shared controls -------------------------------------
  const toolToggle = createGameToolToggle({
    mode: tool,
    canUndo: false,
    tentLabel: 'Place tent',
    reducedMotion: options.reducedMotion,
    onModeChange: (mode) => {
      tool = mode;
      emit('tool', mode);
      render();
    },
  });
  const undo = createIconButton({
    label: 'Undo',
    icon: createIcon('undo'),
    variant: 'secondary',
    onClick: () => {
      const result = model.undo();
      if (result) report(result, 'undo');
    },
  });
  const redo = createIconButton({
    label: 'Redo',
    icon: createIcon('redo'),
    variant: 'secondary',
    onClick: () => {
      const result = model.redo();
      if (result) report(result, 'redo');
    },
  });
  const toolbar = el('div', { className: 'gg-expansion-gameplay__tools' }, [
    toolToggle,
    undo,
    redo,
  ]);

  // --- Directional controls --------------------------------------------------------------------
  const directional = createDirectionalControls({
    size,
    selection,
    visible: settings[SETTING_IDS.directional],
    tool: toolFor(),
    onSelectionChange: (index, direction) => {
      emit('move', direction);
      select(index);
    },
    onBoundary: (direction) => emit('boundary', direction),
    onActivate: (index) => {
      emit('activate', String(index));
      apply([index]);
    },
  });

  // --- Game Settings (the shared presentation, hosted in the editorial sheet) -------------------
  const settingsState = (): GameSettingsState => ({ items: SETTINGS_ITEMS, values: settings });
  const gameSettings = createGameSettings({
    ...settingsState(),
    showTitle: false,
    gameName: 'Trees & Tents',
    globalSettings: { onOpen: () => emit('open-global-settings') },
    onChange: (id, value) => {
      settings[id] = value;
      emit('setting', `${id}=${value}`);
      if (id === SETTING_IDS.autoMark) model.setAutoMark(value);
      if (id === SETTING_IDS.directional && value && selection === null) selection = firstFree();
      gameSettings.update(settingsState());
      render();
    },
  });
  const animations = options.reducedMotion !== true;
  const settingsSheet = createBottomSheet({
    title: 'Game Settings',
    presentation: 'editorial',
    animations,
  });
  getDialogBody(settingsSheet).append(gameSettings.element);

  // --- How to Play shows the gesture demonstration ---------------------------------------------
  const gestures: GestureId[] = size === 15 ? ['spread', 'pinch', 'pan', 'mark'] : ['mark'];
  const howTo = createBottomSheet({ title: 'How to Play', presentation: 'editorial', animations });
  const gestureDemo = createGestureDemonstration({
    gestures,
    showTitle: false,
    reducedMotion: options.reducedMotion,
  });
  getDialogBody(howTo).append(gestureDemo.element);

  function firstFree(): number {
    const free = Array.from({ length: size * size }, (_, i) => i).find(
      (i) => !fixture.given.includes(i),
    );
    return free ?? 0;
  }
  function toolFor() {
    return tool === 'tent'
      ? { label: 'Place tent', icon: createPuzzleGlyph('star') }
      : { label: 'Exclude cell', icon: createIcon('exclude') };
  }
  const markTool = (): MarkTool => (tool === 'tent' ? 'tent' : 'exclude');

  function report(text: string, event: string) {
    message = text;
    emit(event, text);
    render();
  }
  function select(index: number | null) {
    selection = index;
    if (index !== null && interactions && settings[SETTING_IDS.directional] && size === 15) {
      // Keep the selected cell on screen while the dense board is zoomed.
      const rect = demo.frame.getBoundingClientRect();
      if (rect.width > 0)
        interactions.setView(
          revealBoardCell(interactions.getView(), rect.width, rect.height, size, index),
        );
    }
    render();
  }
  function apply(indices: readonly number[]) {
    const result = model.apply(indices, markTool());
    report(result.message, result.changed ? 'apply' : 'no-change');
  }

  function render() {
    const derived = model.cells();
    updateBoard(demo.grid, { cells: derived.map(toBoardState) });
    setBoardGeneratedMarks(
      demo.grid,
      derived.flatMap((cell, i) => (cell.provenance === 'generated' ? [i] : [])),
    );
    const directionalOn = settings[SETTING_IDS.directional] === true;
    markBoardSelection(demo.grid, directionalOn ? selection : null);
    const current = selection === null ? undefined : derived[selection];
    directional.update({
      size,
      selection,
      visible: directionalOn,
      tool: toolFor(),
      selectionState: current ? describeCell(current) : undefined,
      activationBlockedReason:
        current?.kind === 'given' ? 'A given tree cannot be changed.' : undefined,
    });
    updateGameToolToggle(toolToggle, {
      mode: tool,
      canUndo: model.canUndo,
      reducedMotion: options.reducedMotion,
    });
    const hadFocus = (button: HTMLButtonElement) => document.activeElement === button;
    const undoHadFocus = hadFocus(undo);
    const redoHadFocus = hadFocus(redo);
    updateIconButton(undo, { label: 'Undo', variant: 'secondary', disabled: !model.canUndo });
    updateIconButton(redo, { label: 'Redo', variant: 'secondary', disabled: !model.canRedo });
    // A button that just became disabled cannot keep focus: hand it to its partner.
    if (undoHadFocus && undo.disabled && !redo.disabled) redo.focus({ preventScroll: true });
    if (redoHadFocus && redo.disabled && !undo.disabled) undo.focus({ preventScroll: true });
    status.textContent = message;
    history.textContent = model.canUndo
      ? `${model.historyLength} undoable group${model.historyLength === 1 ? '' : 's'} · last: ${model.lastGroup}`
      : 'Nothing to undo yet.';
    root.dataset.autoMark = String(model.autoMark);
  }

  // --- Board gestures stay app-owned: the shared adapter turns them into one history group ------
  let pending: number[] = [];
  const interactions = createBoardInteractions({
    board: demo.root,
    size,
    zoom: size === 15,
    stroke: {
      begin: (index) => {
        pending = [index];
        selection = index;
      },
      visit: (index) => {
        if (!pending.includes(index)) pending.push(index);
      },
      commit: () => {
        const indices = pending;
        pending = [];
        apply(indices);
      },
      cancel: () => {
        pending = [];
      },
    },
    onActivate: (index) => {
      selection = index;
      apply([index]);
    },
  });

  const openSettings = createButton({
    label: 'Game Settings',
    variant: 'secondary',
    onClick: () => openDialog(settingsSheet),
  });
  const openHowTo = createButton({
    label: 'How to Play',
    variant: 'ghost',
    onClick: () => openDialog(howTo),
  });
  const heading = el('h2', {
    className: 'gg-expansion-gameplay__title',
    text: 'Gameplay & Controls',
  });
  const note = el('p', {
    className: 'gg-expansion-gameplay__note',
    text: 'Illustrative fixture · no puzzle rules, verifier or saves',
  });
  const chrome = el('div', { className: 'gg-expansion-gameplay__chrome' }, [
    openSettings,
    openHowTo,
  ]);
  chrome.hidden = options.chrome === false;
  const guide = el(
    'ol',
    { className: 'gg-expansion-gameplay__guide' },
    GUIDE.map((text) => el('li', { text })),
  );
  guide.hidden = options.guide !== true;
  host.append(
    heading,
    note,
    chrome,
    demo.root,
    toolbar,
    directional.element,
    status,
    history,
    guide,
    settingsSheet,
    howTo,
  );
  host.connect = () => {
    interactions.mount();
    if (options.zoom && size === 15)
      // After layout, so the view can be clamped to the real viewport.
      requestAnimationFrame(() => {
        const rect = demo.frame.getBoundingClientRect();
        interactions.setView({ scale: options.zoom!, x: 0, y: 0 });
        if (selection !== null)
          interactions.setView(
            revealBoardCell(interactions.getView(), rect.width, rect.height, size, selection),
          );
      });
    if (options.settingsOpen) openDialog(settingsSheet);
  };
  host.disconnect = () => {
    interactions.unmount();
  };
  root.cleanup = () => {
    interactions.destroy();
    gestureDemo.dispose();
    closeDialog(settingsSheet);
    destroyBottomSheet(settingsSheet);
    destroyBottomSheet(howTo);
  };
  render();
  return root;
}
