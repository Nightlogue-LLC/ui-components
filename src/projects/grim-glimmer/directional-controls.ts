import { uniqueId } from '../../core/id.js';
import {
  BOARD_DIRECTIONS,
  boardPosition,
  isBoardEdge,
  moveBoardSelection,
  type BoardDirection,
} from './board-annotations.js';

/**
 * Directional board-selection controls: four arrows around one activation button. They move a
 * selected cell and apply the current tool to it. They are not zoom or pan controls, and they
 * hold no board, tool, history or preference state: the app owns all of it and passes the full
 * state in every time.
 */
export interface DirectionalControlsLabels {
  /** Name of the control group. */
  group: string;
  up: string;
  down: string;
  left: string;
  right: string;
  /** Visible lead-in for the selected cell, e.g. "Selected cell". */
  selected: string;
  /** Shown while nothing is selected. */
  none: string;
  /** Lead-in for the tool the center button applies. */
  tool: string;
  /** Shown beside a blocked step, by direction, e.g. "Top edge". */
  edge: Record<BoardDirection, string>;
}
export const DIRECTIONAL_CONTROLS_LABELS: Readonly<DirectionalControlsLabels> = {
  group: 'Board selection controls',
  up: 'Move selection up',
  down: 'Move selection down',
  left: 'Move selection left',
  right: 'Move selection right',
  selected: 'Selected cell',
  none: 'No cell selected',
  tool: 'Applies',
  edge: { up: 'Top edge', down: 'Bottom edge', left: 'Left edge', right: 'Right edge' },
};

export interface DirectionalControlsTool {
  /** Plain-text name of the selected gameplay tool, e.g. "Place tent". */
  label: string;
  /** Optional decorative glyph for the center button. It is cloned and hidden from assistive tech. */
  icon?: Node;
}
export interface DirectionalControlsState {
  /** Board dimension (the board is `size` × `size`). */
  size: number;
  /** Row-major selected cell, or null before the first selection. */
  selection: number | null;
  tool: DirectionalControlsTool;
  /** False hides the controls entirely (the Game Settings preference is off). Default true. */
  visible?: boolean;
  disabled?: boolean;
  /** App-owned state of the selected cell, appended to the readout, e.g. "empty". */
  selectionState?: string;
  /** Set when the app cannot apply the tool here (for example a given piece). Plain text. */
  activationBlockedReason?: string;
}
export interface DirectionalControlsOptions extends DirectionalControlsState {
  labels?: Partial<DirectionalControlsLabels>;
  /** A step that stays on the board. The app updates its selection and calls `update`. */
  onSelectionChange: (index: number, direction: BoardDirection) => void;
  /** Center button: the app applies its current tool to this cell. */
  onActivate: (index: number) => void;
  /** A step that would leave the board was requested. Nothing moved (no wrapping). */
  onBoundary?: (direction: BoardDirection) => void;
}
export interface DirectionalControls {
  element: HTMLElement;
  /** Pass the complete app-owned state every time. */
  update(state: DirectionalControlsState): void;
}

const SVG = 'http://www.w3.org/2000/svg';
function arrow(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M12 19V5M5.5 11.5 12 5l6.5 6.5');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.25');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}
function defaultToolGlyph(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const ring = document.createElementNS(SVG, 'circle');
  ring.setAttribute('cx', '12');
  ring.setAttribute('cy', '12');
  ring.setAttribute('r', '7');
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', 'currentColor');
  ring.setAttribute('stroke-width', '2');
  const dot = document.createElementNS(SVG, 'circle');
  dot.setAttribute('cx', '12');
  dot.setAttribute('cy', '12');
  dot.setAttribute('r', '2.5');
  dot.setAttribute('fill', 'currentColor');
  svg.append(ring, dot);
  return svg;
}
const KEYS: Record<string, BoardDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

/**
 * Edge steps keep their button focusable (`aria-disabled`, not `disabled`) so keyboard focus is
 * never lost while moving; the edge is named in text and in the live readout.
 */
export function createDirectionalControls(
  options: DirectionalControlsOptions,
): DirectionalControls {
  const labels: DirectionalControlsLabels = {
    ...DIRECTIONAL_CONTROLS_LABELS,
    ...options.labels,
    edge: { ...DIRECTIONAL_CONTROLS_LABELS.edge, ...options.labels?.edge },
  };
  let state: DirectionalControlsState = { ...options };
  let notice = '';

  const root = document.createElement('section');
  root.className = 'nl-grim-glimmer-directional';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', labels.group);

  const readout = document.createElement('div');
  readout.className = 'nl-grim-glimmer-directional__readout';
  // One polite live region carries the selected cell and any edge notice together.
  const live = document.createElement('div');
  live.className = 'nl-grim-glimmer-directional__live';
  live.setAttribute('role', 'status');
  const selectedLine = document.createElement('p');
  selectedLine.className = 'nl-grim-glimmer-directional__selected';
  const toolLine = document.createElement('p');
  toolLine.className = 'nl-grim-glimmer-directional__tool';
  const noticeLine = document.createElement('p');
  noticeLine.className = 'nl-grim-glimmer-directional__notice';
  const reason = document.createElement('p');
  reason.className = 'nl-grim-glimmer-directional__reason';
  reason.id = uniqueId('nl-directional-reason');
  live.append(selectedLine, noticeLine);
  readout.append(live, toolLine, reason);

  const pad = document.createElement('div');
  pad.className = 'nl-grim-glimmer-directional__pad';
  const buttons = new Map<BoardDirection, HTMLButtonElement>();
  for (const direction of BOARD_DIRECTIONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `nl-grim-glimmer-directional__button nl-grim-glimmer-directional__button--${direction}`;
    button.dataset.direction = direction;
    button.setAttribute('aria-label', labels[direction]);
    button.append(arrow());
    button.addEventListener('click', () => move(direction));
    buttons.set(direction, button);
    pad.append(button);
  }
  const center = document.createElement('button');
  center.type = 'button';
  center.className = 'nl-grim-glimmer-directional__button nl-grim-glimmer-directional__center';
  const centerGlyph = document.createElement('span');
  centerGlyph.className = 'nl-grim-glimmer-directional__glyph';
  centerGlyph.setAttribute('aria-hidden', 'true');
  center.append(centerGlyph);
  center.addEventListener('click', () => {
    if (center.getAttribute('aria-disabled') === 'true' || state.selection === null) return;
    options.onActivate(state.selection);
  });
  pad.append(center);
  root.append(readout, pad);

  function move(direction: BoardDirection) {
    if (state.disabled === true || state.visible === false) return;
    if (state.selection === null) {
      // First step selects the top-left cell so the player always has a visible starting point.
      notice = '';
      options.onSelectionChange(0, direction);
      return;
    }
    const step = moveBoardSelection(state.selection, direction, state.size);
    if (!step.moved) {
      notice = labels.edge[direction];
      paint(state);
      options.onBoundary?.(direction);
      return;
    }
    notice = '';
    options.onSelectionChange(step.index, direction);
  }

  root.addEventListener('keydown', (event) => {
    const direction = KEYS[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    move(direction);
  });

  let lastSelection: number | null | undefined;
  function paint(next: DirectionalControlsState) {
    if (!Number.isSafeInteger(next.size) || next.size < 1)
      throw new RangeError('Board size must be a positive integer');
    if (
      next.selection !== null &&
      (!Number.isSafeInteger(next.selection) ||
        next.selection < 0 ||
        next.selection >= next.size * next.size)
    )
      throw new RangeError('Selected cell is outside the board');
    // A new selection (or board) clears the old edge notice; repainting the same one keeps it.
    if (lastSelection !== undefined && next.selection !== lastSelection) notice = '';
    lastSelection = next.selection;
    state = { ...next };
    const visible = next.visible !== false;
    root.hidden = !visible;
    root.dataset.disabled = String(next.disabled === true);
    root.dataset.size = String(next.size);

    const { selection } = next;
    const position = selection === null ? undefined : boardPosition(selection, next.size);
    const where = position ? `Row ${position.row}, column ${position.column}` : '';
    selectedLine.textContent = position
      ? `${labels.selected}: ${where}${next.selectionState ? `, ${next.selectionState}` : ''}`
      : labels.none;
    toolLine.textContent = `${labels.tool}: ${next.tool.label}`;
    noticeLine.textContent = notice;
    noticeLine.hidden = notice === '';

    for (const direction of BOARD_DIRECTIONS) {
      const button = buttons.get(direction)!;
      const atEdge = selection !== null && isBoardEdge(selection, direction, next.size);
      button.disabled = next.disabled === true;
      button.setAttribute('aria-disabled', String(atEdge));
      button.dataset.edge = String(atEdge);
    }

    const blocked =
      next.disabled === true || selection === null || next.activationBlockedReason !== undefined;
    center.disabled = next.disabled === true;
    center.setAttribute('aria-disabled', String(blocked));
    center.setAttribute(
      'aria-label',
      position ? `${next.tool.label}, ${where.toLowerCase()}` : next.tool.label,
    );
    const why =
      next.activationBlockedReason ??
      (selection === null && next.disabled !== true ? 'Choose a cell with the arrows first.' : '');
    reason.textContent = why;
    reason.hidden = why === '';
    if (why) center.setAttribute('aria-describedby', reason.id);
    else center.removeAttribute('aria-describedby');
    centerGlyph.replaceChildren((next.tool.icon ?? defaultToolGlyph()).cloneNode(true));
  }
  paint(state);
  return { element: root, update: paint };
}
