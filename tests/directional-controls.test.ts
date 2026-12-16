import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createDirectionalControls,
  type DirectionalControlsState,
} from '../src/projects/grim-glimmer/index.js';

afterEach(() => document.body.replaceChildren());

const base: DirectionalControlsState = {
  size: 5,
  selection: 12,
  tool: { label: 'Place tent' },
};
function setup(state: Partial<DirectionalControlsState> = {}) {
  const callbacks = { onSelectionChange: vi.fn(), onActivate: vi.fn(), onBoundary: vi.fn() };
  const controls = createDirectionalControls({ ...base, ...state, ...callbacks });
  document.body.append(controls.element);
  const button = (name: RegExp | string) =>
    [...controls.element.querySelectorAll('button')].find((b) =>
      typeof name === 'string'
        ? b.getAttribute('aria-label') === name
        : name.test(b.getAttribute('aria-label') ?? ''),
    )!;
  const live = () => controls.element.querySelector('[role="status"]')!.textContent;
  return { controls, ...callbacks, button, live };
}

describe('structure and accessible names', () => {
  it('is a named group of four named arrows and one activation button', () => {
    const { controls, button } = setup();
    expect(controls.element.getAttribute('role')).toBe('group');
    expect(controls.element.getAttribute('aria-label')).toBe('Board selection controls');
    const names = [...controls.element.querySelectorAll('button')].map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(names).toEqual([
      'Move selection up',
      'Move selection left',
      'Move selection right',
      'Move selection down',
      'Place tent, row 3, column 3',
    ]);
    expect(button(/^Place tent/).classList.contains('nl-grim-glimmer-directional__center')).toBe(
      true,
    );
  });

  it('shows the selected cell and the tool as visible text, not only as a name', () => {
    const { controls, live } = setup({ selectionState: 'empty' });
    expect(live()).toBe('Selected cell: Row 3, column 3, empty');
    expect(controls.element.textContent).toContain('Applies: Place tent');
  });

  it('keeps every control a native button with a decorative icon', () => {
    const { controls } = setup();
    for (const b of controls.element.querySelectorAll('button')) {
      expect(b.type).toBe('button');
      expect(
        b.querySelector('svg')?.getAttribute('aria-hidden') ?? b.querySelector('[aria-hidden]'),
      ).toBeTruthy();
    }
  });

  it('clones an app-supplied tool glyph instead of moving it, and hides it from assistive tech', () => {
    const icon = document.createElement('span');
    icon.textContent = '★';
    const { controls } = setup({ tool: { label: 'Place tent', icon } });
    expect(controls.element.querySelector('.nl-grim-glimmer-directional__glyph')!.textContent).toBe(
      '★',
    );
    expect(
      controls.element
        .querySelector('.nl-grim-glimmer-directional__glyph')!
        .getAttribute('aria-hidden'),
    ).toBe('true');
    expect(icon.isConnected).toBe(false);
  });
});

describe('movement', () => {
  it.each([
    ['up', 7],
    ['left', 11],
    ['right', 13],
    ['down', 17],
  ] as const)('asks the app to move %s from the middle', (direction, expected) => {
    const { button, onSelectionChange } = setup();
    button(`Move selection ${direction}`).click();
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(expected, direction);
  });

  it('is controlled: it changes nothing until the app passes the new state', () => {
    const { controls, button, live } = setup();
    button('Move selection right').click();
    expect(live()).toBe('Selected cell: Row 3, column 3');
    controls.update({ ...base, selection: 13 });
    expect(live()).toBe('Selected cell: Row 3, column 4');
    expect(button(/^Place tent/).getAttribute('aria-label')).toBe('Place tent, row 3, column 4');
  });

  it('stops at the board edge: no callback, no wrap, an announced edge notice', () => {
    const { controls, button, onSelectionChange, onBoundary, live } = setup({ selection: 4 });
    button('Move selection right').click();
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(onBoundary).toHaveBeenCalledExactlyOnceWith('right');
    expect(live()).toContain('Right edge');
    // The notice clears as soon as the selection changes.
    controls.update({ ...base, selection: 3 });
    expect(live()).not.toContain('edge');
  });

  it('marks edge arrows aria-disabled but keeps them focusable', () => {
    const { button } = setup({ selection: 0 });
    for (const name of ['Move selection up', 'Move selection left']) {
      expect(button(name).getAttribute('aria-disabled')).toBe('true');
      expect(button(name).disabled).toBe(false);
      expect(button(name).dataset.edge).toBe('true');
    }
    for (const name of ['Move selection right', 'Move selection down'])
      expect(button(name).getAttribute('aria-disabled')).toBe('false');
  });

  it.each([5, 6, 8, 15])('works on a board of size %i from its last cell', (size) => {
    const last = size * size - 1;
    const { button, onSelectionChange, onBoundary } = setup({ size, selection: last });
    button('Move selection down').click();
    button('Move selection right').click();
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(onBoundary).toHaveBeenCalledTimes(2);
    button('Move selection up').click();
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(last - size, 'up');
  });

  it('selects the first cell when nothing is selected yet and explains the center button', () => {
    const { button, onSelectionChange, controls } = setup({ selection: null });
    expect(controls.element.textContent).toContain('No cell selected');
    expect(button('Place tent').getAttribute('aria-disabled')).toBe('true');
    expect(button('Place tent').getAttribute('aria-describedby')).toBeTruthy();
    button('Move selection down').click();
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(0, 'down');
  });
});

describe('keyboard', () => {
  it('moves with the arrow keys from any control, and Enter or Space activate buttons natively', () => {
    const { button, onSelectionChange } = setup();
    const center = button(/^Place tent/);
    center.focus();
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      center.dispatchEvent(event);
      return event;
    };
    expect(press('ArrowUp').defaultPrevented).toBe(true);
    expect(onSelectionChange).toHaveBeenLastCalledWith(7, 'up');
    press('ArrowLeft');
    expect(onSelectionChange).toHaveBeenLastCalledWith(11, 'left');
    // Modified arrows and other keys keep their normal meaning.
    onSelectionChange.mockClear();
    expect(press('ArrowDown', { shiftKey: true }).defaultPrevented).toBe(false);
    expect(press('Enter').defaultPrevented).toBe(false);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('keeps focus on the same button while the app updates state', () => {
    const { controls, button } = setup();
    const right = button('Move selection right');
    right.focus();
    controls.update({ ...base, selection: 13 });
    expect(document.activeElement).toBe(right);
    controls.update({ ...base, selection: 14 });
    expect(right.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(right);
  });
});

describe('activation', () => {
  it('applies the current tool to the selected cell through the app', () => {
    const { button, onActivate, controls } = setup();
    button(/^Place tent/).click();
    expect(onActivate).toHaveBeenCalledExactlyOnceWith(12);
    controls.update({ ...base, tool: { label: 'Exclude cell' } });
    expect(button(/^Exclude cell/).getAttribute('aria-label')).toBe(
      'Exclude cell, row 3, column 3',
    );
    expect(controls.element.textContent).toContain('Applies: Exclude cell');
  });

  it('blocks activation with a reason that is announced as the button description', () => {
    const { button, onActivate, controls } = setup({
      activationBlockedReason: 'A given piece cannot be changed.',
    });
    const center = button(/^Place tent/);
    expect(center.getAttribute('aria-disabled')).toBe('true');
    expect(center.disabled).toBe(false);
    expect(document.getElementById(center.getAttribute('aria-describedby')!)!.textContent).toBe(
      'A given piece cannot be changed.',
    );
    center.click();
    expect(onActivate).not.toHaveBeenCalled();
    controls.update(base);
    expect(center.hasAttribute('aria-describedby')).toBe(false);
    center.click();
    expect(onActivate).toHaveBeenCalledOnce();
  });
});

describe('visibility and disabled', () => {
  it('hides completely when the preference is off, and ignores input while hidden', () => {
    const { controls, button, onSelectionChange } = setup({ visible: false });
    expect(controls.element.hidden).toBe(true);
    button('Move selection up').click();
    expect(onSelectionChange).not.toHaveBeenCalled();
    controls.update({ ...base, visible: true });
    expect(controls.element.hidden).toBe(false);
  });

  it('disables every button and ignores key presses while disabled', () => {
    const { controls, button, onSelectionChange, onActivate } = setup({ disabled: true });
    for (const b of controls.element.querySelectorAll('button')) expect(b.disabled).toBe(true);
    controls.element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }),
    );
    button(/^Place tent/).click();
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });
});

describe('validation and labels', () => {
  it('rejects a selection outside the board and a board with no size', () => {
    expect(() => setup({ selection: 25 })).toThrow(RangeError);
    expect(() => setup({ selection: -1 })).toThrow(RangeError);
    expect(() => setup({ size: 0 })).toThrow(RangeError);
  });

  it('lets the app translate every label and renders text only', () => {
    const { controls } = setup({
      selection: 0,
    });
    expect(controls.element.innerHTML).not.toContain('<script');
    const translated = createDirectionalControls({
      ...base,
      tool: { label: '<b>Place</b>' },
      labels: { up: 'Haut', edge: { up: 'Bord haut', down: '', left: '', right: '' } },
      onSelectionChange: vi.fn(),
      onActivate: vi.fn(),
    });
    expect(
      translated.element.querySelector('[data-direction="up"]')!.getAttribute('aria-label'),
    ).toBe('Haut');
    expect(translated.element.querySelector('b')).toBeNull();
    expect(translated.element.textContent).toContain('<b>Place</b>');
  });
});
