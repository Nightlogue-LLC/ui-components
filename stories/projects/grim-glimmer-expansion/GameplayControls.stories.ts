import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { createGameplayDemo, type GameplayDemoOptions } from './gameplay-demo.js';
import { compareModes } from '../../lib/stage.js';

const meta = {
  title: 'Projects/Arcanthology/Feature Expansion/Gameplay & Controls',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-feature-expansion-gameplay-controls',
  parameters: {
    nlTheme: 'moonlit-oxblood',
    nlStage: 'bleed',
    docs: {
      description: {
        component:
          'The composed Gameplay & Controls demonstration for founder review (UICOMP-8). It puts Game Settings, directional board controls, the gesture demonstration (in How to Play), generated-mark presentation and grouped Undo and Redo together on the accepted editorial board with the existing tool toggle. Both preferences start off. Board marks, clues and "verified" tents are illustrative fixtures; the app owns real puzzle state, verification, persistence and gameplay rules.',
      },
    },
  },
  args: {
    size: 6,
    autoMark: false,
    directionalControls: false,
    tool: 'tent',
    chrome: true,
    guide: true,
    reducedMotion: false,
    settingsOpen: false,
    onEvent: fn(),
  },
  argTypes: {
    size: { control: 'inline-radio', options: [5, 6, 8, 15] },
    autoMark: { control: 'boolean' },
    directionalControls: { control: 'boolean' },
    tool: { control: 'inline-radio', options: ['tent', 'exclude'] },
  },
  render: (args) => createGameplayDemo(args),
} satisfies Meta<GameplayDemoOptions>;
export default meta;
type Story = StoryObj<GameplayDemoOptions>;

export const Playground: Story = {};
export const BothPreferencesOn: Story = { args: { autoMark: true, directionalControls: true } };
export const SettingsOpen: Story = { args: { settingsOpen: true } };
export const Size5: Story = { args: { size: 5, autoMark: true, directionalControls: true } };
export const Size8: Story = { args: { size: 8, autoMark: true, directionalControls: true } };
export const Dense15: Story = {
  args: { size: 15, autoMark: true, directionalControls: true, guide: false },
};
export const Dense15Zoomed: Story = {
  args: { size: 15, autoMark: true, directionalControls: true, zoom: 1.8, guide: false },
};
export const ReducedMotion: Story = {
  args: { reducedMotion: true, autoMark: true, directionalControls: true },
};
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  args: { autoMark: true, directionalControls: true, guide: false },
  render: (args, context) =>
    compareModes(context, () => createGameplayDemo(args), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};

export const PreferencesStartOffAndGateTheControls: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.nl-grim-glimmer-directional')).not.toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Game Settings' }));
    const sheet = within(canvasElement.querySelector<HTMLElement>('dialog')!);
    const auto = await sheet.findByRole('switch', { name: /Auto-mark adjacent cells/ });
    const directional = sheet.getByRole('switch', { name: /Directional controls/ });
    await expect(auto).not.toBeChecked();
    await expect(directional).not.toBeChecked();
    await userEvent.click(directional);
    await expect(args.onEvent).toHaveBeenCalledWith('setting', 'directionalControls=true');
    await expect(canvasElement.querySelector('.nl-grim-glimmer-directional')).toBeVisible();
    await expect(canvasElement.querySelector('[data-directional-selection="true"]')).not.toBeNull();
    await userEvent.click(directional);
    await expect(canvasElement.querySelector('.nl-grim-glimmer-directional')).not.toBeVisible();
    await expect(canvasElement.querySelector('[data-directional-selection]')).toBeNull();
    // Closing the sheet returns focus to its opener (a native <dialog> only
    // reacts to Escape from real key presses, so the Close button is used).
    await userEvent.click(sheet.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Game Settings' })).toHaveFocus(),
    );
  },
};

export const HowToPlayShowsGestures: Story = {
  args: { size: 15 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'How to Play' }));
    const dialog = within(canvasElement.querySelector<HTMLElement>('dialog[open]')!);
    await expect(await dialog.findByRole('heading', { name: 'Spread to zoom in' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'One finger to mark' })).toBeVisible();
  },
};

export const SmallBoardsShowOnlyMarkingGesture: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'How to Play' }));
    const dialog = within(canvasElement.querySelector<HTMLElement>('dialog[open]')!);
    await expect(await dialog.findByRole('heading', { name: 'One finger to mark' })).toBeVisible();
    await expect(dialog.queryByRole('heading', { name: 'Spread to zoom in' })).toBeNull();
  },
};
