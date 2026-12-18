import type { Meta, StoryObj } from '@storybook/html-vite';
import { fn } from 'storybook/test';
import { compareModes } from '../../lib/stage.js';
import { createBackgroundPreview, type SupportOptions } from './home-support.js';
const meta = {
  title: 'Projects/Arcanthology/V4/Atmosphere/Background',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-v4-atmosphere-background',
  parameters: { nlTheme: 'moonlit-oxblood', nlStage: 'bleed' },
  args: {
    reducedMotion: false,
    placed: 2,
    total: 5,
    difficulty: 'Easy',
    onBack: fn(),
    onMenu: fn(),
    onCurrent: fn(),
    onNavigate: fn(),
  },
  argTypes: {
    reducedMotion: { control: 'boolean' },
    difficulty: { control: 'select', options: ['Easy', 'Medium', 'Hard'] },
  },
  render: (args) => createBackgroundPreview(args),
} satisfies Meta<SupportOptions>;
export default meta;
type Story = StoryObj<SupportOptions>;
export const Playground: Story = {};
export const ReducedMotion: Story = { args: { reducedMotion: true } };
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  render: (args, context) =>
    compareModes(context, () => createBackgroundPreview(args), {
      theme: 'moonlit-oxblood',
      bleed: true,
    }),
};
