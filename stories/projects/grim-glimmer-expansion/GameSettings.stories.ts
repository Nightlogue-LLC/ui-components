import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  createGameSettingsPreview,
  createGameSettingsStates,
  type GameSettingsFixtureOptions,
} from './game-settings-fixtures.js';
import { compareModes } from '../../lib/stage.js';

const meta = {
  title: 'Projects/Arcanthology/Feature Expansion/Game Settings',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-feature-expansion-game-settings',
  parameters: {
    nlTheme: 'moonlit-oxblood',
    nlStage: 'bleed',
    docs: {
      description: {
        component:
          "Capability-driven presentation for one game's own preferences (UICOMP-8, GG-32). The app passes the complete state: which preferences the game supports, their current values, and any reason or error. The component renders only supported items, keeps each switch at the app's value until the app accepts a change, and points to global Settings instead of repeating appearance, sound, haptics or animations. Storage, defaults, capabilities and gameplay behavior stay app-owned. Both preferences are off by default here.",
      },
    },
  },
  args: {
    autoMark: false,
    directional: false,
    autoMarkState: 'supported',
    directionalState: 'supported',
    panel: 'ready',
    gameName: 'Trees & Tents',
    globalPointer: true,
    hosted: 'sheet',
    initiallyOpen: false,
    saveFails: false,
    reducedMotion: false,
    onChange: fn(),
    onOpenGlobalSettings: fn(),
    onRetry: fn(),
  },
  argTypes: {
    autoMark: { control: 'boolean' },
    directional: { control: 'boolean' },
    autoMarkState: {
      control: 'inline-radio',
      options: ['supported', 'disabled', 'error', 'unsupported'],
    },
    directionalState: {
      control: 'inline-radio',
      options: ['supported', 'disabled', 'error', 'unsupported'],
    },
    panel: { control: 'inline-radio', options: ['ready', 'empty', 'unsupported', 'error'] },
    hosted: { control: 'inline-radio', options: ['inline', 'sheet'] },
    saveFails: { control: 'boolean' },
  },
  render: (args) => createGameSettingsPreview(args),
} satisfies Meta<GameSettingsFixtureOptions>;
export default meta;
type Story = StoryObj<GameSettingsFixtureOptions>;

const settingsDialog = (canvasElement: HTMLElement) =>
  within(canvasElement.querySelector<HTMLElement>('dialog')!);

/** Opens from a "Game Settings" button, hosted in the editorial bottom sheet. */
export const Playground: Story = {};
export const Open: Story = { args: { initiallyOpen: true } };
export const Inline: Story = { args: { hosted: 'inline' } };
export const AllStates: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => createGameSettingsStates(),
};
export const BothEnabled: Story = {
  args: { autoMark: true, directional: true, initiallyOpen: true },
};
export const Disabled: Story = {
  args: { hosted: 'inline', autoMarkState: 'disabled', autoMark: true },
};
export const ItemError: Story = { args: { hosted: 'inline', directionalState: 'error' } };
export const UnsupportedItem: Story = {
  name: 'Unsupported item (not shown)',
  args: { hosted: 'inline', directionalState: 'unsupported' },
};
export const UnsupportedGame: Story = { args: { hosted: 'inline', panel: 'unsupported' } };
export const Empty: Story = { args: { hosted: 'inline', panel: 'empty' } };
export const LoadError: Story = { args: { hosted: 'inline', panel: 'error' } };
export const ReducedMotion: Story = { args: { reducedMotion: true, initiallyOpen: true } };
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  render: (args, context) =>
    compareModes(context, () => createGameSettingsPreview({ ...args, hosted: 'inline' }), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};

export const TogglesAndReportsChanges: Story = {
  args: { initiallyOpen: true },
  play: async ({ canvasElement, args }) => {
    const sheet = settingsDialog(canvasElement);
    const auto = await sheet.findByRole('switch', { name: /Auto-mark adjacent cells/ });
    const directional = sheet.getByRole('switch', { name: /Directional controls/ });
    await expect(auto).not.toBeChecked();
    await expect(directional).not.toBeChecked();
    await userEvent.click(auto);
    await expect(args.onChange).toHaveBeenCalledWith('autoMarkAdjacent', true);
    await expect(auto).toBeChecked();
    await expect(auto).toHaveAccessibleDescription(/marks the cells around a verified tent/i);
    await expect(
      sheet.queryByRole('switch', { name: /sound|haptic|music|appearance/i }),
    ).toBeNull();
  },
};

export const KeyboardAndDismissal: Story = {
  args: { initiallyOpen: true },
  play: async ({ canvasElement }) => {
    const dialog = canvasElement.querySelector<HTMLDialogElement>('dialog')!;
    const sheet = settingsDialog(canvasElement);
    const auto = await sheet.findByRole('switch', { name: /Auto-mark adjacent cells/ });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    auto.focus();
    await userEvent.keyboard(' ');
    await expect(auto).toBeChecked();
    await userEvent.tab();
    await expect(sheet.getByRole('switch', { name: /Directional controls/ })).toHaveFocus();
    // Dismiss with the sheet's Close button (a native <dialog> only reacts to
    // Escape from real key presses, not the synthetic events used here).
    // Focus return is covered by the composed GameplayControls story, which
    // opens the sheet from its button; this story opens it programmatically.
    await userEvent.click(sheet.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  },
};

export const SaveFailureKeepsOldValue: Story = {
  args: { hosted: 'inline', saveFails: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const auto = canvas.getByRole('switch', { name: /Auto-mark adjacent cells/ });
    await userEvent.click(auto);
    await expect(auto).not.toBeChecked();
    await expect(auto).toHaveAccessibleDescription(/Could not save\. Your setting is unchanged\./);
  },
};

export const GlobalSettingsPointer: Story = {
  args: { hosted: 'inline' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open Settings' }));
    await expect(args.onOpenGlobalSettings).toHaveBeenCalledOnce();
  },
};
