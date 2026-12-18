import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  createGestureDemonstration,
  type GestureDemonstrationOptions,
} from '../../../src/projects/grim-glimmer/index.js';
import { createHowToWithGestures } from './gesture-fixtures.js';
import { compareModes } from '../../lib/stage.js';
import './gameplay-demo.css';

const meta = {
  title: 'Projects/Arcanthology/Feature Expansion/Gesture Demonstration',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-feature-expansion-gesture-demonstration',
  parameters: {
    nlTheme: 'moonlit-oxblood',
    nlStage: 'bleed',
    docs: {
      description: {
        component:
          'A lightweight instructional picture for the tutorial and How to Play (UICOMP-8, GG-10): two-finger spread to zoom in, two-finger pinch to zoom out, two-finger drag to pan, and one finger to mark. Each gesture is always written out in words; the animation is an extra. Reduced motion (the device setting, `reducedMotion`, or `animations: false`) and `presentation: "static"` replace it with a start-to-end picture, and the animation can be paused. Real gesture handling stays app-owned (`createBoardInteractions`), and the app chooses which gestures apply to a board. This is not a zoom toolbar.',
      },
    },
  },
  args: { reducedMotion: false, animations: true, presentation: 'animated' },
  argTypes: {
    presentation: { control: 'inline-radio', options: ['animated', 'static'] },
    reducedMotion: { control: 'boolean' },
    animations: { control: 'boolean' },
  },
  render: (args) => stage(createGestureDemonstration(args).element),
} satisfies Meta<GestureDemonstrationOptions>;
export default meta;
type Story = StoryObj<GestureDemonstrationOptions>;

function stage(content: HTMLElement) {
  const frame = document.createElement('div');
  frame.className = 'gg-expansion-gesture-stage gg-v4-scope nl-grim-glimmer-v4';
  frame.append(content);
  return frame;
}

export const Playground: Story = {};
/** The equivalent static presentation used for reduced motion. */
export const Static: Story = { args: { presentation: 'static' } };
export const ReducedMotion: Story = { args: { reducedMotion: true } };
export const AnimationsOff: Story = { args: { animations: false } };
/** Small boards need no zoom, so the app can show only the marking gesture. */
export const MarkingOnly: Story = { args: { gestures: ['mark'] } };
export const ZoomAndPanOnly: Story = { args: { gestures: ['spread', 'pinch', 'pan'] } };
export const InHowToPlay: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Replaces the placeholder zoom illustration in the existing How to Play lesson.',
      },
    },
  },
  render: (args) => createHowToWithGestures(args),
};
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  render: (args, context) =>
    compareModes(context, () => stage(createGestureDemonstration(args).element), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};
export const StaticComparison: Story = {
  parameters: { nlStage: 'self' },
  args: { presentation: 'static' },
  render: (args, context) =>
    compareModes(context, () => stage(createGestureDemonstration(args).element), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};

export const PauseAndResume: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const section = canvasElement.querySelector<HTMLElement>('.nl-grim-glimmer-gestures')!;
    await expect(section.dataset.playing).toBe('true');
    await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }));
    await expect(section.dataset.playing).toBe('false');
    await expect(canvas.getByRole('button', { name: 'Play animation' })).toBeVisible();
  },
};
export const EveryGestureIsDescribedInText: Story = {
  args: { reducedMotion: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const heading of [
      'Spread to zoom in',
      'Pinch to zoom out',
      'Two fingers to move around',
      'One finger to mark',
    ])
      await expect(canvas.getByRole('heading', { name: heading })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: /animation/ })).toBeNull();
  },
};
