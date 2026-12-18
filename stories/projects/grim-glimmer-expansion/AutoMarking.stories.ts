import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { createGameplayDemo, type GameplayDemoOptions } from './gameplay-demo.js';
import { compareModes } from '../../lib/stage.js';

const meta = {
  title: 'Projects/Arcanthology/Feature Expansion/Auto-marking',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-feature-expansion-auto-marking',
  parameters: {
    nlTheme: 'moonlit-oxblood',
    nlStage: 'bleed',
    docs: {
      description: {
        component:
          'Illustrative scenario for review (UICOMP-8, GG-32). Shows X marks generated around a verified tent, how they differ from manual marks, what happens when the source tent is removed, and how Undo and Redo treat a tent and its generated marks as one group. **Everything here is fixture data:** "verified" is a hard-coded list and the neighbour rule exists only for the picture. There is no production verification, solution lookup, persistence or auto-marking rule in this repository. Final verification and provenance semantics are subject to founder approval and stay app-owned. The shared pieces are `setBoardGeneratedMarks` (presentation only) and Game Settings.',
      },
    },
  },
  args: {
    size: 6,
    autoMark: false,
    directionalControls: true,
    tool: 'tent',
    guide: true,
    chrome: true,
    onEvent: fn(),
  },
  argTypes: {
    autoMark: { control: 'boolean' },
    tool: { control: 'inline-radio', options: ['tent', 'exclude'] },
  },
  render: (args) => createGameplayDemo(args),
} satisfies Meta<GameplayDemoOptions>;
export default meta;
type Story = StoryObj<GameplayDemoOptions>;

const cell = (root: HTMLElement, row: number, column: number) =>
  root.querySelector<HTMLElement>(
    `.nl-grim-glimmer-board [aria-label^="Row ${row}, column ${column}:"]`,
  )!;
const generated = (root: HTMLElement) => root.querySelectorAll('[data-generated-mark="true"]');
const press = (root: HTMLElement, name: RegExp | string) =>
  userEvent.click(within(root).getByRole('button', { name }));
/** Walk the selection from row 1, column 1 to a 1-based cell with the arrows. */
async function goTo(root: HTMLElement, row: number, column: number) {
  for (let i = 0; i < 20; i += 1) await press(root, 'Move selection up');
  for (let i = 0; i < 20; i += 1) await press(root, 'Move selection left');
  for (let i = 1; i < row; i += 1) await press(root, 'Move selection down');
  for (let i = 1; i < column; i += 1) await press(root, 'Move selection right');
}

/** Auto-mark starts off. Turn it on in Game Settings and follow the numbered steps. */
export const Playground: Story = {};
/** Opens with a verified tent already placed, so the generated marks are visible straight away. */
export const AutoMarkOn: Story = { args: { autoMark: true, placeTents: [[2, 2]] } };
/** Two tents whose generated marks overlap in column 3. */
export const OverlappingSources: Story = {
  args: {
    autoMark: true,
    placeTents: [
      [2, 2],
      [2, 4],
    ],
  },
};
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  args: { autoMark: true, guide: false, chrome: false },
  render: (args, context) =>
    compareModes(context, () => createGameplayDemo(args), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};

export const GeneratesMarksAroundAVerifiedTent: Story = {
  args: { autoMark: true },
  play: async ({ canvasElement }) => {
    await expect(generated(canvasElement)).toHaveLength(0);
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(cell(canvasElement, 2, 2)).toHaveAccessibleName(/tent, verified/);
    await expect(generated(canvasElement)).toHaveLength(5);
    // Generated marks are described in text, and are not the player's own marks.
    await expect(cell(canvasElement, 1, 1)).toHaveAccessibleDescription('Generated automatically');
    await expect(cell(canvasElement, 1, 1)).toHaveAccessibleName(/X mark/);
    // Row 1, column 3 held the player's own mark, so it is not styled as generated.
    await expect(cell(canvasElement, 1, 3).dataset.generatedMark).toBeUndefined();
  },
};

export const RemovingTheTentRemovesDependentMarksOnly: Story = {
  args: { autoMark: true },
  play: async ({ canvasElement }) => {
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(generated(canvasElement)).toHaveLength(5);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(generated(canvasElement)).toHaveLength(0);
    // The player's own marks (row 1, column 3 and row 6, column 1) are still there.
    await expect(cell(canvasElement, 1, 3)).toHaveAccessibleName(/X mark/);
    await expect(cell(canvasElement, 6, 1)).toHaveAccessibleName(/X mark/);
  },
};

export const OverlappingSourcesKeepSharedMarks: Story = {
  args: { autoMark: true },
  play: async ({ canvasElement }) => {
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await goTo(canvasElement, 2, 4);
    await press(canvasElement, /^Place tent, row 2, column 4/);
    // Row 2, column 3 is next to both tents; removing one keeps it.
    await expect(cell(canvasElement, 2, 3)).toHaveAccessibleDescription('Generated automatically');
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(cell(canvasElement, 2, 3)).toHaveAccessibleDescription('Generated automatically');
    await expect(cell(canvasElement, 1, 1).dataset.generatedMark).toBeUndefined();
    await expect(cell(canvasElement, 1, 5)).toHaveAccessibleDescription('Generated automatically');
  },
};

export const GroupedUndoAndRedo: Story = {
  args: { autoMark: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(canvas.getByText(/1 undoable group/)).toBeVisible();
    await expect(generated(canvasElement)).toHaveLength(5);
    await press(canvasElement, 'Undo');
    // One Undo removes the tent and all five generated marks together.
    await expect(generated(canvasElement)).toHaveLength(0);
    await expect(cell(canvasElement, 2, 2)).toHaveAccessibleName(/empty/);
    await expect(canvas.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await press(canvasElement, 'Redo');
    await expect(generated(canvasElement)).toHaveLength(5);
    await expect(cell(canvasElement, 2, 2)).toHaveAccessibleName(/tent, verified/);
  },
};

export const ManualMarkIsKeptWhenAdopted: Story = {
  args: { autoMark: true, tool: 'exclude' },
  play: async ({ canvasElement }) => {
    await goTo(canvasElement, 2, 3);
    await press(canvasElement, /^Exclude cell, row 2, column 3/);
    await expect(cell(canvasElement, 2, 3)).toHaveAccessibleName(/X mark/);
    await expect(cell(canvasElement, 2, 3).dataset.generatedMark).toBeUndefined();
  },
};

export const AutoMarkOffCreatesNothing: Story = {
  play: async ({ canvasElement }) => {
    await goTo(canvasElement, 2, 2);
    await press(canvasElement, /^Place tent, row 2, column 2/);
    await expect(generated(canvasElement)).toHaveLength(0);
  },
};
