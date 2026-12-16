import {
  createBottomSheet,
  destroyBottomSheet,
} from '../../../src/components/bottom-sheet/index.js';
import { createButton } from '../../../src/components/button/index.js';
import { openDialog, getDialogBody } from '../../../src/components/dialog/index.js';
import {
  createGameSettings,
  type GameSettings,
  type GameSettingItem,
  type GameSettingsState,
} from '../../../src/projects/grim-glimmer/index.js';
import { overlayHost } from '../grim-glimmer-v4/overlay-primitives.js';
import { el } from '../../lib/dom.js';
import './gameplay-demo.css';

/**
 * Story fixtures for Game Settings. The capability answers, reasons and save failures below are
 * labelled review data: the app owns capabilities, defaults, storage and what a switch does.
 */
export type CapabilityFixture = 'supported' | 'disabled' | 'error' | 'unsupported';
export type PanelFixture = 'ready' | 'unsupported' | 'error' | 'empty';
export interface GameSettingsFixtureOptions {
  /** Initial values. Both preferences are off by default in the demonstration. */
  autoMark?: boolean;
  directional?: boolean;
  autoMarkState?: CapabilityFixture;
  directionalState?: CapabilityFixture;
  panel?: PanelFixture;
  gameName?: string;
  globalPointer?: boolean;
  /** `sheet` hosts the content in the editorial bottom sheet, as the app would. */
  hosted?: 'inline' | 'sheet';
  initiallyOpen?: boolean;
  /** Each change request is answered with a save failure instead of being applied. */
  saveFails?: boolean;
  reducedMotion?: boolean;
  onChange?: (id: string, value: boolean) => void;
  onOpenGlobalSettings?: () => void;
  onRetry?: () => void;
}

const BASE: Record<string, Omit<GameSettingItem, 'support' | 'disabledReason' | 'error'>> = {
  autoMark: {
    id: 'autoMarkAdjacent',
    label: 'Auto-mark adjacent cells',
    description:
      'Fixture copy: marks the cells around a verified tent with X. Generated marks look different from yours and go away if you remove the tent.',
  },
  directional: {
    id: 'directionalControls',
    label: 'Directional controls',
    description:
      'Shows arrow buttons under the board so you can move a selected cell and place marks without tapping it.',
  },
};
const REASONS = {
  autoMark: 'Fixture reason: finish the tutorial board to unlock this.',
  directional: 'Fixture reason: not available on a screen this small.',
};
const SAVE_ERROR = 'Could not save. Your setting is unchanged.';

function item(
  key: 'autoMark' | 'directional',
  state: CapabilityFixture,
  failed: boolean,
): GameSettingItem {
  const base = BASE[key]!;
  return {
    ...base,
    support: state === 'unsupported' ? 'unsupported' : 'supported',
    disabledReason: state === 'disabled' ? REASONS[key] : undefined,
    error: state === 'error' || failed ? SAVE_ERROR : undefined,
  };
}

type Host = HTMLElement & { cleanup?: () => void };
/** One Game Settings panel with a local, controlled value store and optional sheet hosting. */
export function createGameSettingsPreview(options: GameSettingsFixtureOptions = {}): Host {
  const values: Record<string, boolean> = {
    autoMarkAdjacent: options.autoMark === true,
    directionalControls: options.directional === true,
  };
  let failed: string | undefined;
  const state = (): GameSettingsState => ({
    status: options.panel === 'empty' ? 'ready' : options.panel,
    items:
      options.panel === 'empty'
        ? []
        : [
            item('autoMark', options.autoMarkState ?? 'supported', failed === BASE.autoMark!.id),
            item(
              'directional',
              options.directionalState ?? 'supported',
              failed === BASE.directional!.id,
            ),
          ],
    values,
  });
  const panel: GameSettings = createGameSettings({
    ...state(),
    showTitle: options.hosted === 'sheet' ? false : undefined,
    gameName: options.gameName ?? 'Trees & Tents',
    globalSettings:
      options.globalPointer === false ? false : { onOpen: options.onOpenGlobalSettings },
    onRetry: options.onRetry,
    onChange: (id, value) => {
      options.onChange?.(id, value);
      if (options.saveFails) failed = id;
      else {
        failed = undefined;
        values[id] = value;
      }
      panel.update(state());
    },
  });
  const root = overlayHost() as Host;
  root.classList.add('gg-expansion-settings');
  if (options.hosted === 'sheet') {
    const sheet = createBottomSheet({
      title: 'Game Settings',
      presentation: 'editorial',
      animations: options.reducedMotion !== true,
    });
    getDialogBody(sheet).append(panel.element);
    root.append(
      el('p', {
        className: 'gg-v4-overlay-note',
        text: 'Game Settings preview · opens in the editorial sheet',
      }),
      createButton({
        label: 'Game Settings',
        variant: 'secondary',
        onClick: () => openDialog(sheet),
      }),
      sheet,
    );
    queueMicrotask(() => {
      if (options.initiallyOpen && root.isConnected) openDialog(sheet);
    });
    root.cleanup = () => destroyBottomSheet(sheet);
  } else {
    root.append(el('div', { className: 'gg-expansion-gallery__card' }, [panel.element]));
  }
  return root;
}

/** Every state at once, for review captures. */
export function createGameSettingsStates(): HTMLElement {
  const cases: [string, GameSettingsFixtureOptions][] = [
    ['Supported · both off (default)', {}],
    ['Supported · both on', { autoMark: true, directional: true }],
    ['One option disabled with a reason', { autoMarkState: 'disabled', autoMark: true }],
    ['One option reports an error', { directionalState: 'error' }],
    ['One option unsupported (not shown)', { directionalState: 'unsupported' }],
    ['Game has no game-specific settings', { panel: 'unsupported' }],
    ['No supported settings right now (empty)', { panel: 'empty' }],
    ['Settings could not be loaded', { panel: 'error', onRetry: () => undefined }],
  ];
  const root = el('div', { className: 'gg-expansion-gallery gg-v4-scope nl-grim-glimmer-v4' });
  for (const [label, options] of cases) {
    const preview = createGameSettingsPreview({ ...options, hosted: 'inline' });
    const card = preview.querySelector('.gg-expansion-gallery__card')!;
    card.prepend(el('p', { className: 'gg-expansion-gallery__label', text: label }));
    root.append(card);
  }
  return root;
}
