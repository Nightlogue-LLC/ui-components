import { boardPosition } from '../../../src/projects/grim-glimmer/index.js';

/**
 * STORY-ONLY ILLUSTRATIVE FIXTURE. This is not production puzzle verification, solution lookup,
 * persistence or an auto-marking rule. `verified` is a hard-coded list that stands in for the app
 * deciding "this tent is confirmed"; the 8-neighbour rule and the provenance choices below exist
 * only so the review story can show generated marks, removal, overlap and grouped history. Final
 * semantics are subject to founder approval and stay app-owned (gothic-cozy-puzzles).
 */
export type MarkTool = 'tent' | 'exclude';
export type MarkProvenance = 'manual' | 'generated' | 'both';
export interface AutoMarkFixture {
  size: number;
  /** Cells holding a given piece. They never take marks. */
  given: readonly number[];
  /** Tents the fixture treats as verified (a stand-in for the app's verdict). */
  verified: readonly number[];
  /** Manual X marks present before the player does anything. */
  manual?: readonly number[];
}
export interface AutoMarkSnapshot {
  tents: ReadonlySet<number>;
  manual: ReadonlySet<number>;
}
export interface DerivedCell {
  kind: 'empty' | 'given' | 'tent' | 'mark';
  /** Present only for marks. */
  provenance?: MarkProvenance;
  /** Verified tents that generate this mark. */
  sources: readonly number[];
  /** A placed tent the fixture does not treat as verified. */
  verified?: boolean;
}
export interface HistoryGroup {
  label: string;
  before: AutoMarkSnapshot;
  after: AutoMarkSnapshot;
}

/**
 * Fixture for a supported board size: two verified tents whose neighbourhoods overlap (column 3
 * of rows 1 to 3), a third verified tent near the far corner, three given pieces, and two manual
 * marks (one beside the first tents, one far away). Cells and positions are illustrative.
 */
export function autoMarkFixture(size: number): AutoMarkFixture {
  const at = (row: number, column: number) => row * size + column;
  return {
    size,
    given: [at(0, 1), at(2, 2), at(size - 1, 3)],
    verified: [at(1, 1), at(1, 3), at(size - 2, size - 2)],
    manual: [at(0, 2), at(size - 1, 0)],
  };
}
/** The 6×6 fixture used by the scenario and the unit tests. */
export const AUTO_MARK_FIXTURE: AutoMarkFixture = autoMarkFixture(6);

const snapshot = (tents: Iterable<number>, manual: Iterable<number>): AutoMarkSnapshot => ({
  tents: new Set(tents),
  manual: new Set(manual),
});

export class AutoMarkingModel {
  readonly fixture: AutoMarkFixture;
  private state: AutoMarkSnapshot;
  private undoStack: HistoryGroup[] = [];
  private redoStack: HistoryGroup[] = [];
  private enabled: boolean;

  constructor(fixture: AutoMarkFixture = AUTO_MARK_FIXTURE, autoMark = false) {
    this.fixture = fixture;
    this.enabled = autoMark;
    this.state = snapshot([], fixture.manual ?? []);
  }

  get autoMark() {
    return this.enabled;
  }
  /** A preference change is not a move, so it never enters history. */
  setAutoMark(on: boolean) {
    this.enabled = on;
  }
  get canUndo() {
    return this.undoStack.length > 0;
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }
  get historyLength() {
    return this.undoStack.length;
  }
  get lastGroup(): string | undefined {
    return this.undoStack.at(-1)?.label;
  }
  get nextRedo(): string | undefined {
    return this.redoStack.at(-1)?.label;
  }
  get tents(): ReadonlySet<number> {
    return this.state.tents;
  }
  get manual(): ReadonlySet<number> {
    return this.state.manual;
  }

  private neighbours(index: number): number[] {
    const { size } = this.fixture;
    const { row, column } = boardPosition(index, size);
    const out: number[] = [];
    for (let r = row - 1; r <= row + 1; r += 1)
      for (let c = column - 1; c <= column + 1; c += 1) {
        if (r < 1 || c < 1 || r > size || c > size || (r === row && c === column)) continue;
        out.push((r - 1) * size + (c - 1));
      }
    return out;
  }

  /** Verified, currently placed tents around a cell. Empty while Auto-mark is off. */
  sourcesOf(index: number, state: AutoMarkSnapshot = this.state): number[] {
    if (!this.enabled) return [];
    return this.neighbours(index).filter(
      (n) => state.tents.has(n) && this.fixture.verified.includes(n),
    );
  }

  cell(index: number, state: AutoMarkSnapshot = this.state): DerivedCell {
    if (this.fixture.given.includes(index)) return { kind: 'given', sources: [] };
    if (state.tents.has(index))
      return { kind: 'tent', sources: [], verified: this.fixture.verified.includes(index) };
    const sources = this.sourcesOf(index, state);
    const manual = state.manual.has(index);
    if (!manual && sources.length === 0) return { kind: 'empty', sources };
    return {
      kind: 'mark',
      sources,
      provenance: manual && sources.length ? 'both' : manual ? 'manual' : 'generated',
    };
  }

  cells(state: AutoMarkSnapshot = this.state): DerivedCell[] {
    return Array.from({ length: this.fixture.size ** 2 }, (_, i) => this.cell(i, state));
  }

  private describe(index: number) {
    const { row, column } = boardPosition(index, this.fixture.size);
    return `row ${row}, column ${column}`;
  }

  /**
   * One player action (a tap, or a drag across `indices`) is ONE history group: the tent or mark
   * and every generated mark that follows from it are undone and redone together. The first cell
   * decides add or remove, so a drag paints or erases consistently.
   */
  apply(indices: readonly number[], tool: MarkTool): { changed: boolean; message: string } {
    const targets = [...new Set(indices)].filter((i) => !this.fixture.given.includes(i));
    const first = targets[0];
    if (first === undefined) return { changed: false, message: 'Given pieces cannot be changed.' };
    const before = this.state;
    const tents = new Set(before.tents);
    const manual = new Set(before.manual);
    let verb: string;
    if (tool === 'tent') {
      const remove = tents.has(first);
      for (const i of targets) {
        if (remove) tents.delete(i);
        else {
          tents.add(i);
          // A tent takes the place of the player's own mark on that cell.
          manual.delete(i);
        }
      }
      verb = remove ? 'Removed tent' : 'Placed tent';
    } else {
      const remove = manual.has(first);
      for (const i of targets) {
        if (tents.has(i)) continue;
        if (remove) manual.delete(i);
        else manual.add(i);
      }
      verb = remove ? 'Cleared X' : 'Marked X';
    }
    const after: AutoMarkSnapshot = { tents, manual };
    const same =
      tents.size === before.tents.size &&
      manual.size === before.manual.size &&
      [...tents].every((i) => before.tents.has(i)) &&
      [...manual].every((i) => before.manual.has(i));
    if (same) return { changed: false, message: 'Nothing changed.' };
    const generatedBefore = this.cells(before).filter((c) => c.provenance === 'generated').length;
    const generatedAfter = this.cells(after).filter((c) => c.provenance === 'generated').length;
    const delta = generatedAfter - generatedBefore;
    const place = targets.length === 1 ? this.describe(first) : `${targets.length} cells`;
    const extra =
      delta > 0
        ? ` + ${delta} generated mark${delta === 1 ? '' : 's'}`
        : delta < 0
          ? ` − ${-delta} generated mark${delta === -1 ? '' : 's'}`
          : '';
    const label = `${verb} at ${place}${extra}`;
    this.state = after;
    this.undoStack.push({ label, before, after });
    this.redoStack = [];
    return { changed: true, message: `${label}.` };
  }

  undo(): string | undefined {
    const group = this.undoStack.pop();
    if (!group) return undefined;
    this.state = group.before;
    this.redoStack.push(group);
    return `Undid: ${group.label}.`;
  }
  redo(): string | undefined {
    const group = this.redoStack.pop();
    if (!group) return undefined;
    this.state = group.after;
    this.undoStack.push(group);
    return `Redid: ${group.label}.`;
  }
}
