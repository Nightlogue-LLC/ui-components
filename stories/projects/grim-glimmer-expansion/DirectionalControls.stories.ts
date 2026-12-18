import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { createGameplayDemo, type GameplayDemoOptions, type DemoSize } from './gameplay-demo.js';
import { compareModes } from '../../lib/stage.js';

const meta = {
  title: 'Projects/Arcanthology/Feature Expansion/Directional Controls',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-feature-expansion-directional-controls',
  parameters: {
    nlTheme: 'moonlit-oxblood',
    nlStage: 'bleed',
    docs: {
      description: {
        component:
          'Four arrows around a center activation button, with a visible selected-cell ring on the board (UICOMP-8, GG-34). Arrows move the selection one cell and stop at the board edge; they never wrap. The center button applies the currently selected gameplay tool to the selected cell. These are not zoom or pan controls. On a zoomed board the app pans the board so the selected cell stays visible (`revealBoardCell`). The app owns the selection, tool, history and the board; the demonstration board below is fixture data only. Visibility comes from the Directional controls preference in Game Settings.',
      },
    },
  },
  args: {
    size: 6,
    directionalControls: true,
    autoMark: false,
    tool: 'tent',
    chrome: true,
    reducedMotion: false,
    onEvent: fn(),
  },
  argTypes: {
    size: { control: 'inline-radio', options: [5, 6, 8, 15] },
    directionalControls: { control: 'boolean' },
    tool: { control: 'inline-radio', options: ['tent', 'exclude'] },
    autoMark: { control: 'boolean' },
  },
  render: (args) => createGameplayDemo(args),
} satisfies Meta<GameplayDemoOptions>;
export default meta;
type Story = StoryObj<GameplayDemoOptions>;

const press = (root: HTMLElement, name: RegExp | string) =>
  userEvent.click(within(root).getByRole('button', { name }));
const readout = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('.nl-grim-glimmer-directional__selected')!;
const cellAt = (canvasElement: HTMLElement, row: number, column: number) =>
  canvasElement.querySelector<HTMLElement>(
    `.nl-grim-glimmer-board [aria-label^="Row ${row}, column ${column}:"]`,
  )!;

export const Playground: Story = {};
export const Size5: Story = { args: { size: 5 } };
export const Size8: Story = { args: { size: 8 } };
/** 15×15 at base zoom: the board cells are small, the controls are the same size. */
export const Dense15: Story = { args: { size: 15 } };
/** 15×15 zoomed to the supported maximum; the board follows the selected cell. */
export const Dense15Zoomed: Story = {
  args: { size: 15, zoom: 1.8 },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('.nl-grim-glimmer-zoom-content')).not.toBeNull(),
    );
    for (let step = 0; step < 14; step += 1) await press(canvasElement, 'Move selection right');
    await expect(readout(canvasElement)).toHaveTextContent('Row 1, column 15');
    // The selected cell is inside the viewport even though the board is zoomed.
    const frame = canvasElement.querySelector('.gg-v4-grid-frame')!.getBoundingClientRect();
    const cell = cellAt(canvasElement, 1, 15).getBoundingClientRect();
    await expect(cell.right).toBeLessThanOrEqual(frame.right + 1);
    await expect(cell.left).toBeGreaterThanOrEqual(frame.left - 1);
  },
};
export const HiddenByPreference: Story = {
  args: { directionalControls: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.nl-grim-glimmer-directional')).not.toBeVisible();
    await expect(canvasElement.querySelector('[data-directional-selection]')).toBeNull();
  },
};
export const ExcludeTool: Story = { args: { tool: 'exclude' } };
export const ReducedMotion: Story = { args: { reducedMotion: true } };
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  render: (args, context) =>
    compareModes(context, () => createGameplayDemo({ ...args, chrome: false }), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};
export const AllSupportedSizes: Story = {
  name: 'All supported sizes',
  parameters: { nlStage: 'self' },
  render: (args) => {
    const grid = document.createElement('div');
    grid.className = 'gg-expansion-gallery nl-grim-glimmer-v4 gg-v4-scope';
    for (const size of [5, 6, 8, 15] as DemoSize[]) {
      const card = document.createElement('div');
      card.className = 'gg-expansion-gallery__card';
      card.append(createGameplayDemo({ ...args, size, chrome: false }));
      grid.append(card);
    }
    return grid;
  },
};

export const MovementStopsAtEdges: Story = {
  args: { size: 5 },
  play: async ({ canvasElement, args }) => {
    // Selection starts on the first free cell: row 1, column 1.
    await expect(readout(canvasElement)).toHaveTextContent('Row 1, column 1');
    await expect(cellAt(canvasElement, 1, 1)).toHaveAttribute('aria-current', 'true');
    await press(canvasElement, 'Move selection up');
    await press(canvasElement, 'Move selection left');
    await expect(readout(canvasElement)).toHaveTextContent('Row 1, column 1');
    await expect(
      canvasElement.querySelector('.nl-grim-glimmer-directional__notice'),
    ).toHaveTextContent('Left edge');
    await expect(args.onEvent).toHaveBeenCalledWith('boundary', 'left');
    for (let step = 0; step < 6; step += 1) await press(canvasElement, 'Move selection right');
    // Five columns: it stops at column 5 and does not wrap to row 2.
    await expect(readout(canvasElement)).toHaveTextContent('Row 1, column 5');
    await press(canvasElement, 'Move selection down');
    await expect(readout(canvasElement)).toHaveTextContent('Row 2, column 5');
    await expect(cellAt(canvasElement, 2, 5)).toHaveAttribute('aria-current', 'true');
    await expect(cellAt(canvasElement, 1, 1)).not.toHaveAttribute('aria-current');
  },
};

export const CenterAppliesSelectedTool: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await press(canvasElement, 'Move selection down');
    await press(canvasElement, 'Move selection right');
    // Row 2, column 2 with the tent tool.
    await expect(canvas.getByRole('button', { name: 'Place tent, row 2, column 2' })).toBeVisible();
    await press(canvasElement, /^Place tent, row 2/);
    await expect(cellAt(canvasElement, 2, 2)).toHaveAccessibleName(/tent/);
    await press(canvasElement, 'Exclude cell');
    await press(canvasElement, 'Move selection right');
    await press(canvasElement, /^Exclude cell, row 2, column 3/);
    await expect(cellAt(canvasElement, 2, 3)).toHaveAccessibleName(/X mark/);
    // Undo reverts the last placement as one step.
    await press(canvasElement, 'Undo');
    await expect(cellAt(canvasElement, 2, 3)).toHaveAccessibleName(/empty/);
  },
};

export const KeyboardArrows: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: /^Place tent, row 1/ }).focus();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');
    await expect(readout(canvasElement)).toHaveTextContent('Row 2, column 3');
    // Focus stays on the control while the selection moves.
    await expect(
      canvas.getByRole('button', { name: /^Place tent, row 2, column 3/ }),
    ).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(cellAt(canvasElement, 2, 3)).toHaveAccessibleName(/tent/);
  },
};

export const GivenPieceBlocksActivation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await press(canvasElement, 'Move selection right');
    // Row 1, column 2 holds a given tree in the fixture.
    const center = canvas.getByRole('button', { name: /^Place tent, row 1, column 2/ });
    await expect(center).toHaveAttribute('aria-disabled', 'true');
    await expect(center).toHaveAccessibleDescription('A given tree cannot be changed.');
    await userEvent.click(center);
    await expect(cellAt(canvasElement, 1, 2)).toHaveAccessibleName(/given tree/);
  },
};
