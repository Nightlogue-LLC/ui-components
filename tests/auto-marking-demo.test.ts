// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  AUTO_MARK_FIXTURE,
  AutoMarkingModel,
} from '../stories/projects/grim-glimmer-expansion/auto-marking-model.js';

// Fixture cells (0-based indices on the 6×6 board): verified tents at 7 and 9 overlap on column 3
// (cells 2, 8 and the given 14); 28 is a third verified tent; 18 is placeable but not verified.
const [A, B, C, UNVERIFIED, SHARED, MANUAL_NEAR, MANUAL_FAR] = [7, 9, 28, 18, 8, 2, 30];
const marks = (model: AutoMarkingModel) =>
  model.cells().flatMap((c, i) => (c.kind === 'mark' ? [[i, c.provenance] as const] : []));

describe('illustrative auto-marking fixture', () => {
  it('starts with only the fixture manual marks and no generated marks', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    expect(marks(model)).toEqual([
      [MANUAL_NEAR, 'manual'],
      [MANUAL_FAR, 'manual'],
    ]);
  });

  it('generates marks around a verified tent and keeps them visibly generated', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    model.apply([A], 'tent');
    const generated = marks(model).filter(([, p]) => p === 'generated');
    // 8 neighbours minus the given piece at 14 and minus the manual mark at 2 (which is "both").
    expect(generated.map(([i]) => i).sort((a, b) => a - b)).toEqual([0, 6, 8, 12, 13]);
    expect(model.cell(MANUAL_NEAR).provenance).toBe('both');
    expect(model.cell(14).kind).toBe('given');
  });

  it('creates nothing for an unverified tent or while Auto-mark is off', () => {
    const on = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    on.apply([UNVERIFIED], 'tent');
    expect(marks(on).every(([, p]) => p === 'manual')).toBe(true);
    const off = new AutoMarkingModel(AUTO_MARK_FIXTURE, false);
    off.apply([A], 'tent');
    expect(marks(off).every(([, p]) => p === 'manual')).toBe(true);
  });

  it('removes dependent marks with their tent but keeps independent manual marks', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    model.apply([A], 'tent');
    model.apply([A], 'tent');
    expect(model.tents.has(A)).toBe(false);
    expect(marks(model)).toEqual([
      [MANUAL_NEAR, 'manual'],
      [MANUAL_FAR, 'manual'],
    ]);
  });

  it('keeps a mark that still has another source, and one the player adopted', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    model.apply([A], 'tent');
    model.apply([B], 'tent');
    expect(model.cell(SHARED).sources).toEqual([A, B]);
    model.apply([A], 'tent');
    expect(model.cell(SHARED)).toMatchObject({
      kind: 'mark',
      provenance: 'generated',
      sources: [B],
    });
    // Adopting a generated mark by hand makes it the player's own.
    model.apply([SHARED], 'exclude');
    expect(model.cell(SHARED).provenance).toBe('both');
    model.apply([B], 'tent');
    expect(model.cell(SHARED).provenance).toBe('manual');
  });

  it('treats a tap or a drag with its generated marks as one undoable group', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    const before = marks(model);
    const placed = model.apply([A], 'tent');
    expect(placed.message).toMatch(/Placed tent at row 2, column 2 \+ 5 generated marks/);
    expect(model.historyLength).toBe(1);
    model.apply([C], 'tent');
    expect(model.historyLength).toBe(2);
    model.undo();
    expect(model.tents.has(C)).toBe(false);
    expect(model.tents.has(A)).toBe(true);
    model.undo();
    expect(marks(model)).toEqual(before);
    expect(model.canUndo).toBe(false);
    model.redo();
    expect(model.tents.has(A)).toBe(true);
    expect(marks(model).filter(([, p]) => p === 'generated')).toHaveLength(5);
    expect(model.canRedo).toBe(true);
    model.apply([UNVERIFIED], 'tent');
    expect(model.canRedo).toBe(false);
  });

  it('paints a drag as a single group and decides add or remove from the first cell', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, false);
    model.apply([3, 4, 5], 'exclude');
    expect(model.historyLength).toBe(1);
    expect([3, 4, 5].every((i) => model.manual.has(i))).toBe(true);
    model.apply([3, 4, 5, 10], 'exclude');
    expect([3, 4, 5].some((i) => model.manual.has(i))).toBe(false);
    expect(model.manual.has(10)).toBe(false);
    model.undo();
    expect([3, 4, 5].every((i) => model.manual.has(i))).toBe(true);
  });

  it('ignores given pieces, replaces a manual mark under a new tent, and never records no-ops', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, true);
    expect(model.apply([1], 'tent')).toMatchObject({ changed: false });
    expect(model.apply([1], 'exclude')).toMatchObject({ changed: false });
    expect(model.historyLength).toBe(0);
    model.apply([MANUAL_FAR], 'tent');
    expect(model.cell(MANUAL_FAR).kind).toBe('tent');
    model.undo();
    expect(model.cell(MANUAL_FAR).provenance).toBe('manual');
    model.apply([A], 'tent');
    expect(model.apply([A], 'exclude')).toMatchObject({ changed: false });
  });

  it('does not put preference changes in history', () => {
    const model = new AutoMarkingModel(AUTO_MARK_FIXTURE, false);
    model.apply([A], 'tent');
    model.setAutoMark(true);
    expect(model.historyLength).toBe(1);
    expect(marks(model).filter(([, p]) => p === 'generated')).toHaveLength(5);
  });
});
