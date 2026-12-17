import { createBadge } from '../../components/badge/index.js';
import { createButton } from '../../components/button/index.js';
import { createSwitch, updateSwitch } from '../../components/switch/index.js';
import { uniqueId } from '../../core/id.js';

/**
 * Game Settings: presentation for one game's own preferences, driven by what the app says that
 * game supports. It owns no storage, defaults, capability list or gameplay behavior: the app passes
 * the complete state in every time and decides what a change means. Global settings (appearance,
 * sound, haptics, animations) are never shown here; the panel only points to them.
 */
export interface GameSettingItem {
  /** Stable app-owned id, passed back in `onChange`. */
  id: string;
  /** Plain-text switch name, e.g. "Auto-mark adjacent cells". */
  label: string;
  /** Plain-text explanation, linked to the switch with aria-describedby. */
  description: string;
  /**
   * The app's capability answer for the current game. `unsupported` items are not rendered at
   * all, so the panel never advertises a preference the game cannot honor. Default `supported`.
   */
  support?: 'supported' | 'unsupported';
  /** Why the switch is unavailable right now (for example "Finish the tutorial first"). */
  disabledReason?: string;
  /** App-reported failure for this preference (for example a save error). Plain text. */
  error?: string;
}

export interface GameSettingsState {
  items: readonly GameSettingItem[];
  /** Current value per item id, owned by the app. A missing id is off. */
  values: Readonly<Record<string, boolean>>;
  /**
   * `ready` (default) renders the supported items, or the empty note when there are none.
   * `unsupported`: the game declares no game-specific settings. `error`: the app could not load
   * them. Both replace the list with a message.
   */
  status?: 'ready' | 'unsupported' | 'error';
  /** Plain-text override for the empty, unsupported or error message. */
  message?: string;
}

export interface GameSettingsOptions extends GameSettingsState {
  /** Section heading. Default "Game Settings". */
  title?: string;
  /** False omits the visible heading (for a host that already shows it) and names the section. */
  showTitle?: boolean;
  /** Game name for the scope line, e.g. "Trees & Tents". Omit for "this game". */
  gameName?: string;
  /** The app changed a switch. The panel stays at its old value until `update` says otherwise. */
  onChange: (id: string, value: boolean) => void;
  /** Shows the pointer to global Settings. Omit `onOpen` to show the sentence without a button. */
  globalSettings?: { note?: string; buttonLabel?: string; onOpen?: () => void } | false;
  /** Shown with the error state. Omit to show the message without a retry button. */
  onRetry?: () => void;
}
export interface GameSettings {
  element: HTMLElement;
  /** Pass the complete app-owned state every time. */
  update(state: GameSettingsState): void;
}

export const GAME_SETTINGS_MESSAGES = {
  empty: 'No game settings are available for this puzzle yet.',
  unsupported: 'This game has no game-specific settings.',
  error: 'Game settings could not be loaded.',
  global: 'Appearance, sound, haptics and animations apply to every game. Change them in Settings.',
} as const;

interface Row {
  item: HTMLLIElement;
  control: HTMLElement;
  input: HTMLInputElement;
  description: HTMLElement;
  reason: HTMLElement;
  error: HTMLElement;
  lastError: string;
}

function paragraph(className: string, id?: string) {
  const node = document.createElement('p');
  node.className = className;
  if (id) node.id = id;
  return node;
}

export function createGameSettings(options: GameSettingsOptions): GameSettings {
  let state: GameSettingsState = { ...options };
  const root = document.createElement('section');
  root.className = 'nl-grim-glimmer-game-settings';

  const heading = document.createElement('h2');
  heading.className = 'nl-grim-glimmer-game-settings__title';
  heading.id = uniqueId('nl-game-settings-title');
  heading.textContent = options.title ?? 'Game Settings';
  if (options.showTitle === false) root.setAttribute('aria-label', heading.textContent);
  else root.setAttribute('aria-labelledby', heading.id);

  // Scope line: separates these preferences from the app-wide Settings at a glance.
  const scope = document.createElement('p');
  scope.className = 'nl-grim-glimmer-game-settings__scope';
  scope.append(
    createBadge({ label: 'This game only', tone: 'accent' }),
    document.createTextNode(options.gameName ? ` ${options.gameName}` : ''),
  );

  const list = document.createElement('ul');
  list.className = 'nl-grim-glimmer-game-settings__list';
  const note = paragraph('nl-grim-glimmer-game-settings__note');
  note.setAttribute('role', 'status');
  const retry = createButton({
    label: 'Try again',
    variant: 'secondary',
    onClick: () => options.onRetry?.(),
  });
  retry.classList.add('nl-grim-glimmer-game-settings__retry');
  // One polite region for failures that arrive after the panel is already open.
  const live = paragraph('nl-grim-glimmer-visually-hidden');
  live.setAttribute('role', 'status');

  const global = document.createElement('div');
  global.className = 'nl-grim-glimmer-game-settings__global';
  const globalNote = paragraph('nl-grim-glimmer-game-settings__global-note');
  const globalButton = createButton({
    label: options.globalSettings
      ? (options.globalSettings.buttonLabel ?? 'Open Settings')
      : 'Open Settings',
    variant: 'ghost',
    onClick: () => {
      if (options.globalSettings) options.globalSettings.onOpen?.();
    },
  });
  global.append(globalNote, globalButton);

  root.append(
    ...(options.showTitle === false ? [] : [heading]),
    scope,
    list,
    note,
    retry,
    live,
    global,
  );

  const rows = new Map<string, Row>();
  const describedBy = (row: Row) =>
    [row.description, row.reason, row.error]
      .filter((node) => !node.hidden)
      .map((node) => node.id)
      .join(' ');

  function makeRow(id: string): Row {
    const item = document.createElement('li');
    item.className = 'nl-grim-glimmer-game-settings__item';
    item.dataset.settingId = id;
    const control = createSwitch({
      label: id,
      checked: false,
      onChange: (next) => {
        // Controlled: show the app's value again, then ask. The app accepts through `update`.
        const row = rows.get(id);
        if (row) row.input.checked = state.values[id] === true;
        options.onChange(id, next);
      },
    });
    const input = control.querySelector('input')!;
    const description = paragraph(
      'nl-grim-glimmer-game-settings__description',
      uniqueId('nl-gs-d'),
    );
    const reason = paragraph('nl-grim-glimmer-game-settings__reason', uniqueId('nl-gs-r'));
    const error = paragraph('nl-grim-glimmer-game-settings__error', uniqueId('nl-gs-e'));
    item.append(control, description, reason, error);
    return { item, control, input, description, reason, error, lastError: '' };
  }

  function paint(next: GameSettingsState) {
    state = { ...next };
    const status = next.status ?? 'ready';
    const seen = new Set<string>();
    const supported =
      status === 'ready' ? next.items.filter((item) => item.support !== 'unsupported') : [];
    const ids = new Set<string>();
    for (const item of supported) {
      if (!item.label.trim()) throw new Error('Game Settings items require a non-empty label');
      if (ids.has(item.id)) throw new Error(`Duplicate Game Settings item id "${item.id}"`);
      ids.add(item.id);
    }
    const ordered: HTMLLIElement[] = [];
    let announce = '';
    for (const item of supported) {
      seen.add(item.id);
      let row = rows.get(item.id);
      if (!row) {
        row = makeRow(item.id);
        rows.set(item.id, row);
      }
      const disabled = item.disabledReason !== undefined;
      updateSwitch(row.control, {
        label: item.label,
        checked: next.values[item.id] === true,
        disabled,
      });
      row.item.dataset.state = item.error ? 'error' : disabled ? 'disabled' : 'supported';
      row.description.textContent = item.description;
      row.reason.textContent = item.disabledReason ?? '';
      row.reason.hidden = !disabled;
      row.error.textContent = item.error ?? '';
      row.error.hidden = !item.error;
      row.input.setAttribute('aria-describedby', describedBy(row));
      // A new failure is announced once; repainting the same failure stays quiet.
      if (item.error && item.error !== row.lastError) announce = `${item.label}: ${item.error}`;
      row.lastError = item.error ?? '';
      ordered.push(row.item);
    }
    for (const [id, row] of rows)
      if (!seen.has(id)) {
        row.item.remove();
        rows.delete(id);
      }
    // Reconcile in place: move only rows that are out of position, so adding an item after (or
    // before) the focused row never moves it. If a reorder must move the focused row, put focus
    // back on its switch afterwards.
    const active = document.activeElement;
    ordered.forEach((node, i) => {
      const at = list.children[i] ?? null;
      if (at !== node) list.insertBefore(node, at);
    });
    if (active instanceof HTMLElement && list.contains(active) && document.activeElement !== active)
      active.focus({ preventScroll: true });
    list.hidden = ordered.length === 0;

    const message =
      status === 'unsupported'
        ? (next.message ?? GAME_SETTINGS_MESSAGES.unsupported)
        : status === 'error'
          ? (next.message ?? GAME_SETTINGS_MESSAGES.error)
          : ordered.length === 0
            ? (next.message ?? GAME_SETTINGS_MESSAGES.empty)
            : '';
    note.textContent = message;
    note.hidden = message === '';
    root.dataset.status = status === 'ready' && ordered.length === 0 ? 'empty' : status;
    retry.hidden = !(status === 'error' && options.onRetry);
    if (announce) live.textContent = announce;

    const pointer = options.globalSettings;
    global.hidden = pointer === false;
    if (pointer !== false) {
      globalNote.textContent = pointer?.note ?? GAME_SETTINGS_MESSAGES.global;
      globalButton.hidden = !pointer?.onOpen;
    }
  }
  paint(state);
  return { element: root, update: paint };
}
