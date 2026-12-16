import { afterEach, describe, expect, it } from 'vitest';
import {
  BOARD_DIRECTIONS,
  boardPosition,
  createBoard,
  isBoardEdge,
  markBoardSelection,
  moveBoardSelection,
  revealBoardCell,
  setBoardGeneratedMarks,
  updateBoard,
  type BoardCellState,
  type BoardDirection,
} from '../src/projects/grim-glimmer/index.js';

afterEach(() => document.body.replaceChildren());

// Every size the board supports today, including the dense 15×15.
const SIZES = [5, 6, 8, 15] as const;
const empty = (size: number): BoardCellState[] =>
  Array.from({ length: size * size }, () => 'empty');
function board(size: number) {
  const grid = createBoard({ size, mode: 'interactive', label: 'Test board', cells: empty(size) });
  document.body.append(grid);
  return grid;
}

describe('moveBoardSelection', () => {
  it.each(SIZES)('moves one cell in each direction on a board of size %i', (size) => {
    const middle = Math.floor(size / 2) * size + Math.floor(size / 2);
    expect(moveBoardSelection(middle, 'up', size)).toEqual({ index: middle - size, moved: true });
    expect(moveBoardSelection(middle, 'down', size)).toEqual({ index: middle + size, moved: true });
    expect(moveBoardSelection(middle, 'left', size)).toEqual({ index: middle - 1, moved: true });
    expect(moveBoardSelection(middle, 'right', size)).toEqual({ index: middle + 1, moved: true });
  });

  it.each(SIZES)('stops at every boundary of a board of size %i and never wraps', (size) => {
    const last = size * size - 1;
    const stops: [number, BoardDirection][] = [
      [0, 'up'],
      [0, 'left'],
      [size - 1, 'up'],
      [size - 1, 'right'],
      [last - size + 1, 'down'],
      [last - size + 1, 'left'],
      [last, 'down'],
      [last, 'right'],
    ];
    for (const [index, direction] of stops) {
      expect(moveBoardSelection(index, direction, size)).toEqual({ index, moved: false });
      expect(isBoardEdge(index, direction, size)).toBe(true);
    }
    // Right of the last column must not land on the first cell of the next row.
    expect(moveBoardSelection(size - 1, 'right', size).index).toBe(size - 1);
    expect(moveBoardSelection(size, 'left', size).index).toBe(size);
  });

  it('reaches every cell of a board by walking and never leaves it', () => {
    const size = 6;
    const seen = new Set<number>();
    let index = 0;
    for (let row = 0; row < size; row += 1) {
      for (let step = 0; step < size + 2; step += 1) {
        seen.add(index);
        index = moveBoardSelection(index, row % 2 === 0 ? 'right' : 'left', size).index;
      }
      index = moveBoardSelection(index, 'down', size).index;
    }
    expect(seen.size).toBe(size * size);
  });

  it('handles the smallest board and rejects values that are not on the board', () => {
    expect(BOARD_DIRECTIONS.map((d) => moveBoardSelection(0, d, 1).moved)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(() => moveBoardSelection(25, 'up', 5)).toThrow(RangeError);
    expect(() => moveBoardSelection(-1, 'up', 5)).toThrow(RangeError);
    expect(() => moveBoardSelection(1.5, 'up', 5)).toThrow(RangeError);
    expect(() => moveBoardSelection(0, 'up', 0)).toThrow(RangeError);
  });

  it('reports one-based row and column', () => {
    expect(boardPosition(0, 5)).toEqual({ row: 1, column: 1 });
    expect(boardPosition(13, 5)).toEqual({ row: 3, column: 4 });
    expect(boardPosition(224, 15)).toEqual({ row: 15, column: 15 });
  });
});

describe('markBoardSelection', () => {
  it('marks exactly one cell, moves the mark, and clears it with null', () => {
    const grid = board(5);
    markBoardSelection(grid, 7);
    const selected = () =>
      [...grid.children].filter((c) => (c as HTMLElement).dataset.directionalSelection);
    expect(selected()).toEqual([grid.children[7]]);
    expect(grid.children[7]!.getAttribute('aria-current')).toBe('true');
    markBoardSelection(grid, 8);
    expect(selected()).toEqual([grid.children[8]]);
    expect(grid.children[7]!.hasAttribute('aria-current')).toBe(false);
    markBoardSelection(grid, null);
    expect(selected()).toEqual([]);
    expect(grid.querySelector('[aria-current]')).toBeNull();
  });

  it('survives updateBoard, which rewrites labels, and leaves state and focus alone', () => {
    const grid = board(5);
    const cell = grid.children[3] as HTMLElement;
    cell.focus();
    markBoardSelection(grid, 3);
    const cells = empty(5);
    cells[3] = 'placed';
    updateBoard(grid, { cells });
    expect(cell.dataset.directionalSelection).toBe('true');
    expect(cell.classList.contains('nl-grim-glimmer-board__cell--placed')).toBe(true);
    expect(document.activeElement).toBe(cell);
  });

  it('rejects an index off the board and a node that is not a board', () => {
    const grid = board(5);
    expect(() => markBoardSelection(grid, 25)).toThrow(RangeError);
    expect(() => markBoardSelection(document.createElement('div'), 0)).toThrow(/createBoard/);
  });
});

describe('setBoardGeneratedMarks', () => {
  const described = (cell: Element) =>
    (cell.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent);

  it('flags only the listed cells with a visible badge and a text description', () => {
    const grid = board(5);
    setBoardGeneratedMarks(grid, [2, 4]);
    const flagged = [...grid.children].filter((c) => (c as HTMLElement).dataset.generatedMark);
    expect(flagged).toEqual([grid.children[2], grid.children[4]]);
    expect(described(grid.children[2]!)).toEqual(['Generated automatically']);
    expect(
      grid.children[2]!.querySelector('.nl-grim-glimmer-board__generated-badge'),
    ).not.toBeNull();
    expect(grid.children[2]!.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(described(grid.children[0]!)).toEqual([]);
  });

  it('is a full replacement: unlisted cells return to the manual presentation', () => {
    const grid = board(5);
    setBoardGeneratedMarks(grid, [2, 4]);
    setBoardGeneratedMarks(grid, [4]);
    expect(grid.children[2]!.hasAttribute('data-generated-mark')).toBe(false);
    expect(grid.children[2]!.hasAttribute('aria-describedby')).toBe(false);
    expect(grid.children[2]!.querySelector('.nl-grim-glimmer-board__generated-badge')).toBeNull();
    expect(grid.querySelectorAll('.nl-grim-glimmer-board__generated-badge')).toHaveLength(1);
    setBoardGeneratedMarks(grid, []);
    expect(grid.querySelector('[data-generated-mark]')).toBeNull();
  });

  it('does not duplicate nodes when repainted, keeps other descriptions, and survives updateBoard', () => {
    const grid = board(5);
    const cell = grid.children[2] as HTMLElement;
    cell.setAttribute('aria-describedby', 'other');
    setBoardGeneratedMarks(grid, [2], { description: 'Auto mark' });
    setBoardGeneratedMarks(grid, [2], { description: 'Auto mark' });
    expect(cell.querySelectorAll('.nl-grim-glimmer-board__generated-badge')).toHaveLength(1);
    expect(cell.getAttribute('aria-describedby')!.split(' ')).toHaveLength(2);
    const cells = empty(5);
    cells[2] = 'excluded';
    updateBoard(grid, { cells });
    expect(cell.dataset.generatedMark).toBe('true');
    expect(cell.getAttribute('aria-label')).toMatch(/Row 1, column 3/);
    setBoardGeneratedMarks(grid, []);
    expect(cell.getAttribute('aria-describedby')).toBe('other');
  });

  it('rejects indices that are not on the board', () => {
    expect(() => setBoardGeneratedMarks(board(5), [25])).toThrow(RangeError);
  });
});

describe('revealBoardCell', () => {
  const size = 15;
  const frame = { width: 300, height: 300 };
  const reveal = (view: { scale: number; x: number; y: number }, index: number) =>
    revealBoardCell(view, frame.width, frame.height, size, index);

  it('leaves an already visible cell alone and never changes scale', () => {
    const view = { scale: 1.5, x: -50, y: -50 };
    expect(reveal(view, 5 * size + 5)).toEqual(view);
  });

  it('pans the minimum distance to bring a cell on each side into view', () => {
    const unit = (frame.width / size) * 1.5;
    const zoomed = { scale: 1.5, x: 0, y: 0 };
    const farRight = reveal(zoomed, size - 1);
    expect(farRight.x).toBeCloseTo(-(size * unit - frame.width));
    expect(farRight.scale).toBe(1.5);
    const farDown = reveal(zoomed, (size - 1) * size);
    expect(farDown.y).toBeCloseTo(-(size * unit - frame.height));
    // And back: revealing the first cell returns to the origin.
    expect(reveal(farRight, 0).x).toBeCloseTo(0);
  });

  it('is a no-op at base zoom for every cell', () => {
    const base = { scale: 1, x: 0, y: 0 };
    for (const index of [0, 14, 112, 210, 224]) expect(reveal(base, index)).toEqual(base);
  });
});
