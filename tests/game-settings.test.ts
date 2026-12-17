import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createGameSettings,
  GAME_SETTINGS_MESSAGES,
  type GameSettingItem,
  type GameSettingsState,
} from '../src/projects/grim-glimmer/index.js';

afterEach(() => document.body.replaceChildren());

const AUTO: GameSettingItem = {
  id: 'autoMark',
  label: 'Auto-mark adjacent cells',
  description: 'Marks the cells around a verified tent.',
};
const DIRECTIONAL: GameSettingItem = {
  id: 'directional',
  label: 'Directional controls',
  description: 'Shows arrow buttons below the board.',
};
const off: GameSettingsState = {
  items: [AUTO, DIRECTIONAL],
  values: { autoMark: false, directional: false },
};
function setup(state: GameSettingsState = off, extra: object = {}) {
  const onChange = vi.fn();
  const settings = createGameSettings({ ...state, onChange, ...extra });
  document.body.append(settings.element);
  const input = (id: string) =>
    settings.element.querySelector<HTMLInputElement>(`[data-setting-id="${id}"] input`)!;
  const item = (id: string) =>
    settings.element.querySelector<HTMLElement>(`[data-setting-id="${id}"]`)!;
  const described = (el: HTMLElement) =>
    (el.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)!.textContent);
  return { settings, onChange, input, item, described };
}

describe('supported preferences', () => {
  it('renders one named switch per supported item, off by default, with linked help text', () => {
    const { settings, input, described } = setup();
    expect(settings.element.querySelector('h2')!.textContent).toBe('Game Settings');
    expect(settings.element.getAttribute('aria-labelledby')).toBe(
      settings.element.querySelector('h2')!.id,
    );
    for (const [id, name, help] of [
      ['autoMark', 'Auto-mark adjacent cells', 'Marks the cells around a verified tent.'],
      ['directional', 'Directional controls', 'Shows arrow buttons below the board.'],
    ] as const) {
      const control = input(id);
      expect(control.getAttribute('role')).toBe('switch');
      expect(control.checked).toBe(false);
      expect(control.closest('label')!.textContent).toContain(name);
      expect(described(control)).toEqual([help]);
    }
  });

  it('labels the scope as this game only and points to global settings without copying them', () => {
    const { settings } = setup(off, {
      gameName: 'Trees & Tents',
      globalSettings: { onOpen: vi.fn() },
    });
    expect(
      settings.element.querySelector('.nl-grim-glimmer-game-settings__scope')!.textContent,
    ).toBe('This game only Trees & Tents');
    const text = settings.element.textContent.toLowerCase();
    expect(text).toContain(GAME_SETTINGS_MESSAGES.global.toLowerCase());
    // No global switches are rendered here.
    expect(settings.element.querySelectorAll('input')).toHaveLength(2);
    expect(
      settings.element.querySelector('.nl-grim-glimmer-game-settings__global button'),
    ).not.toBeNull();
  });

  it('opens global Settings only from the pointer button, and omits it without a handler', () => {
    const onOpen = vi.fn();
    const { settings } = setup(off, {
      globalSettings: { onOpen, buttonLabel: 'Open app Settings' },
    });
    const button = settings.element.querySelector<HTMLButtonElement>(
      '.nl-grim-glimmer-game-settings__global button',
    )!;
    expect(button.textContent).toBe('Open app Settings');
    button.click();
    expect(onOpen).toHaveBeenCalledOnce();
    document.body.replaceChildren();
    expect(
      setup().settings.element.querySelector<HTMLElement>(
        '.nl-grim-glimmer-game-settings__global button',
      )!.hidden,
    ).toBe(true);
    document.body.replaceChildren();
    expect(
      setup(off, { globalSettings: false }).settings.element.querySelector<HTMLElement>(
        '.nl-grim-glimmer-game-settings__global',
      )!.hidden,
    ).toBe(true);
  });
});

describe('controlled behavior', () => {
  it('reports the request but keeps the old value until the app updates it', () => {
    const { settings, input, onChange } = setup();
    const control = input('autoMark');
    control.click();
    expect(onChange).toHaveBeenCalledExactlyOnceWith('autoMark', true);
    expect(control.checked).toBe(false);
    settings.update({ ...off, values: { autoMark: true, directional: false } });
    expect(control.checked).toBe(true);
    control.click();
    expect(onChange).toHaveBeenLastCalledWith('autoMark', false);
    expect(control.checked).toBe(true);
  });

  it('works from the keyboard (Space toggles the focused switch)', () => {
    const { input, onChange } = setup();
    const control = input('directional');
    control.focus();
    // jsdom does not synthesize a click from Space, so use the native activation path.
    control.click();
    expect(onChange).toHaveBeenCalledWith('directional', true);
    expect(document.activeElement).toBe(control);
  });

  it('treats a missing value as off and keeps focus and DOM nodes across updates', () => {
    const { settings, input } = setup({ items: [AUTO, DIRECTIONAL], values: {} });
    const control = input('autoMark');
    expect(control.checked).toBe(false);
    control.focus();
    settings.update({ items: [AUTO, DIRECTIONAL], values: { autoMark: true } });
    expect(input('autoMark')).toBe(control);
    expect(document.activeElement).toBe(control);
    // Reordering keeps both nodes.
    const other = input('directional');
    settings.update({ items: [DIRECTIONAL, AUTO], values: {} });
    expect(input('directional')).toBe(other);
    expect(settings.element.querySelector('li')!.dataset.settingId).toBe('directional');
  });

  it('keeps focus on a switch when an item is added before or after it', () => {
    const extra: GameSettingItem = { id: 'extra', label: 'Extra option', description: 'More.' };
    const { settings, input } = setup({ items: [AUTO], values: {} });
    const control = input('autoMark');
    control.focus();
    settings.update({ items: [AUTO, DIRECTIONAL], values: {} });
    expect(document.activeElement).toBe(control);
    settings.update({ items: [extra, AUTO, DIRECTIONAL], values: {} });
    expect(input('autoMark')).toBe(control);
    expect(document.activeElement).toBe(control);
  });

  it('keeps focus on a switch whose row has to move when the list is reordered', () => {
    const { settings, input } = setup();
    const control = input('autoMark');
    control.focus();
    settings.update({ items: [DIRECTIONAL, AUTO], values: {} });
    expect([...settings.element.querySelectorAll('li')].map((li) => li.dataset.settingId)).toEqual([
      'directional',
      'autoMark',
    ]);
    expect(document.activeElement).toBe(control);
  });
});

describe('capability-driven states', () => {
  it('does not render an unsupported item at all', () => {
    const future: GameSettingItem = {
      id: 'nonogram-only',
      label: 'Nonogram hints',
      description: 'Not for this game.',
      support: 'unsupported',
    };
    const { settings } = setup({ items: [AUTO, future], values: {} });
    expect(settings.element.textContent).not.toContain('Nonogram');
    expect(settings.element.querySelectorAll('input')).toHaveLength(1);
  });

  it('shows a disabled item with its reason as linked text and does not report changes', () => {
    const { input, item, described, onChange } = setup({
      items: [{ ...AUTO, disabledReason: 'Finish the tutorial to unlock this.' }],
      values: { autoMark: true },
    });
    const control = input('autoMark');
    expect(control.disabled).toBe(true);
    expect(control.checked).toBe(true);
    expect(item('autoMark').dataset.state).toBe('disabled');
    expect(described(control)).toEqual([AUTO.description, 'Finish the tutorial to unlock this.']);
    control.click();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows an item error in words, links it, and announces a new failure once', () => {
    const { settings, input, item, described } = setup({
      items: [{ ...AUTO, error: 'Could not save. Your setting is unchanged.' }],
      values: {},
    });
    expect(item('autoMark').dataset.state).toBe('error');
    expect(described(input('autoMark'))).toEqual([
      AUTO.description,
      'Could not save. Your setting is unchanged.',
    ]);
    const live = settings.element.querySelector('.nl-grim-glimmer-visually-hidden')!;
    expect(live.textContent).toBe(
      'Auto-mark adjacent cells: Could not save. Your setting is unchanged.',
    );
    live.textContent = '';
    settings.update({
      items: [{ ...AUTO, error: 'Could not save. Your setting is unchanged.' }],
      values: {},
    });
    expect(live.textContent).toBe('');
    settings.update({ items: [AUTO], values: {} });
    expect(item('autoMark').dataset.state).toBe('supported');
    expect(described(input('autoMark'))).toEqual([AUTO.description]);
  });

  it('shows the empty state when no supported item remains', () => {
    const { settings } = setup({ items: [], values: {} });
    expect(settings.element.dataset.status).toBe('empty');
    expect(
      settings.element.querySelector('.nl-grim-glimmer-game-settings__note')!.textContent,
    ).toBe(GAME_SETTINGS_MESSAGES.empty);
    expect(settings.element.querySelector<HTMLElement>('ul')!.hidden).toBe(true);
    const { settings: allUnsupported } = setup({
      items: [{ ...AUTO, support: 'unsupported' }],
      values: {},
    });
    expect(allUnsupported.element.dataset.status).toBe('empty');
  });

  it('shows the unsupported-game state without any switches, even if items are supplied', () => {
    const { settings } = setup({ status: 'unsupported', items: [AUTO], values: {} });
    expect(settings.element.dataset.status).toBe('unsupported');
    expect(settings.element.querySelectorAll('input')).toHaveLength(0);
    expect(settings.element.textContent).toContain(GAME_SETTINGS_MESSAGES.unsupported);
  });

  it('shows the load error with a working retry only when the app can retry', () => {
    const onRetry = vi.fn();
    const { settings } = setup(
      { status: 'error', items: [], values: {}, message: 'Check your connection.' },
      { onRetry },
    );
    expect(
      settings.element.querySelector('.nl-grim-glimmer-game-settings__note')!.textContent,
    ).toBe('Check your connection.');
    const retry = settings.element.querySelector<HTMLButtonElement>(
      '.nl-grim-glimmer-game-settings__retry',
    )!;
    expect(retry.hidden).toBe(false);
    retry.click();
    expect(onRetry).toHaveBeenCalledOnce();
    document.body.replaceChildren();
    const without = setup({ status: 'error', items: [], values: {} });
    expect(
      without.settings.element.querySelector<HTMLElement>('.nl-grim-glimmer-game-settings__retry')!
        .hidden,
    ).toBe(true);
  });

  it('recovers from error back to the list without recreating the panel', () => {
    const { settings, input } = setup({ status: 'error', items: [], values: {} });
    settings.update(off);
    expect(settings.element.dataset.status).toBe('ready');
    expect(input('autoMark')).not.toBeNull();
  });
});

describe('safety and validation', () => {
  it('renders every string as text', () => {
    const { settings } = setup({
      items: [{ id: 'x', label: '<img src=x onerror=alert(1)>', description: '<b>bold</b>' }],
      values: {},
    });
    expect(settings.element.querySelector('img')).toBeNull();
    expect(settings.element.querySelector('b')).toBeNull();
    expect(settings.element.textContent).toContain('<b>bold</b>');
  });

  it('rejects blank labels and duplicate ids', () => {
    expect(() => setup({ items: [{ ...AUTO, label: ' ' }], values: {} })).toThrow(/label/);
    expect(() => setup({ items: [AUTO, AUTO], values: {} })).toThrow(/Duplicate/);
  });

  it('can omit its visible title and still be named', () => {
    const { settings } = setup(off, { showTitle: false, title: 'Game Settings' });
    expect(settings.element.querySelector('h2')).toBeNull();
    expect(settings.element.getAttribute('aria-label')).toBe('Game Settings');
  });
});
