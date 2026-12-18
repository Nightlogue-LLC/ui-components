import type { Meta, StoryObj } from '@storybook/html-vite';
import { compareModes } from '../../lib/stage.js';
import { specimen, theme } from './shared.js';
const meta = {
  title: 'Projects/Arcanthology/V3/Foundations',
  // Story ID pinned to the former title so existing links keep working.
  id: 'projects-grim-glimmer-v3-foundations',
  parameters: { nlTheme: theme },
  render: () => specimen('buttons'),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
export const LightDarkComparison: Story = {
  parameters: { nlStage: 'self' },
  render: (_, context) => compareModes(context, () => specimen('buttons'), { theme }),
};
