import { uniqueId } from '../../core/id.js';

/**
 * Presentation helpers for a board made by `createBoard` / `createCluedBoard`. They move no
 * pieces and know no rules: the app owns the selection, the marks and where generated marks come
 * from. They only describe cells to the player, and survive `updateBoard`, which rewrites each
 * cell's `aria-label` (descriptions use `aria-describedby`, never the label).
 */
export type BoardDirection = 'up' | 'down' | 'left' | 'right';
export const BOARD_DIRECTIONS: readonly BoardDirection[] = ['up', 'left', 'right', 'down'];

export interface BoardPosition {
  /** 1-based, as announced to the player. */
  row: number;
  column: number;
}
export interface BoardMove {
  /** The resulting index. Equal to the starting index when the move was blocked. */
  index: number;
  moved: boolean;
}

function checkSize(size: number) {
  if (!Number.isSafeInteger(size) || size < 1)
    throw new RangeError('Board size must be a positive integer');
}
function checkIndex(index: number, size: number) {
  checkSize(size);
  if (!Number.isSafeInteger(index) || index < 0 || index >= size * size)
    throw new RangeError(`Cell index ${index} is outside a ${size}×${size} board`);
}

/** Row and column (1-based) of a row-major cell index. */
export function boardPosition(index: number, size: number): BoardPosition {
  checkIndex(index, size);
  return { row: Math.floor(index / size) + 1, column: (index % size) + 1 };
}

/**
 * One step of directional selection. Movement stops at the board edge: it never wraps to the
 * opposite side and never moves onto the next row.
 */
export function moveBoardSelection(
  index: number,
  direction: BoardDirection,
  size: number,
): BoardMove {
  checkIndex(index, size);
  const row = Math.floor(index / size);
  const column = index % size;
  const next =
    direction === 'up' && row > 0
      ? index - size
      : direction === 'down' && row < size - 1
        ? index + size
        : direction === 'left' && column > 0
          ? index - 1
          : direction === 'right' && column < size - 1
            ? index + 1
            : index;
  return { index: next, moved: next !== index };
}

/** True when a step in `direction` would leave the board. */
export function isBoardEdge(index: number, direction: BoardDirection, size: number): boolean {
  return !moveBoardSelection(index, direction, size).moved;
}

function cellsOf(grid: HTMLElement): HTMLElement[] {
  const cells = [...grid.children].filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node.dataset.index !== undefined,
  );
  if (cells.length === 0 || cells.length !== grid.children.length)
    throw new Error('Expected the .nl-grim-glimmer-board element made by createBoard');
  return cells;
}

/**
 * Draws the visible selected-cell indicator (a ring that does not depend on color alone) and sets
 * `aria-current` on that cell. Pass `null` to clear it. Only one cell is selected at a time. The
 * cell's state, marks and keyboard focus are untouched.
 */
export function markBoardSelection(grid: HTMLElement, index: number | null): void {
  const cells = cellsOf(grid);
  if (index !== null && (!Number.isSafeInteger(index) || index < 0 || index >= cells.length))
    throw new RangeError(`Cell index ${index} is outside this board`);
  cells.forEach((cell, position) => {
    const selected = position === index;
    if (selected) {
      cell.dataset.directionalSelection = 'true';
      cell.setAttribute('aria-current', 'true');
    } else if (cell.dataset.directionalSelection) {
      delete cell.dataset.directionalSelection;
      cell.removeAttribute('aria-current');
    }
  });
}

export interface GeneratedMarkOptions {
  /** Nonvisual equivalent of the generated styling. Default "Generated automatically". */
  description?: string;
}
const generated = new WeakMap<HTMLElement, { badge: HTMLElement; label: HTMLElement }>();

/**
 * Marks which cells hold a mark the app generated (for example, by an assistance preference), as
 * opposed to one the player made. It only restyles and describes those cells; it neither creates
 * a mark nor decides provenance. Pass the full set each time: cells no longer listed return to
 * the normal manual presentation. The provenance rules are an app decision.
 */
export function setBoardGeneratedMarks(
  grid: HTMLElement,
  indices: Iterable<number>,
  options: GeneratedMarkOptions = {},
): void {
  const cells = cellsOf(grid);
  const wanted = new Set(indices);
  for (const index of wanted)
    if (!Number.isSafeInteger(index) || index < 0 || index >= cells.length)
      throw new RangeError(`Cell index ${index} is outside this board`);
  const description = options.description ?? 'Generated automatically';
  cells.forEach((cell, index) => {
    const parts = generated.get(cell);
    if (!wanted.has(index)) {
      if (!parts) return;
      parts.badge.remove();
      parts.label.remove();
      generated.delete(cell);
      delete cell.dataset.generatedMark;
      const rest = (cell.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter((id) => id && id !== parts.label.id);
      if (rest.length) cell.setAttribute('aria-describedby', rest.join(' '));
      else cell.removeAttribute('aria-describedby');
      return;
    }
    if (parts) {
      parts.label.textContent = description;
      return;
    }
    const badge = document.createElement('span');
    badge.className = 'nl-grim-glimmer-board__generated-badge';
    badge.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.id = uniqueId('nl-generated-mark');
    label.hidden = true;
    label.textContent = description;
    cell.append(badge, label);
    cell.dataset.generatedMark = 'true';
    const described = (cell.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    cell.setAttribute('aria-describedby', [...described, label.id].join(' '));
    generated.set(cell, { badge, label });
  });
}
