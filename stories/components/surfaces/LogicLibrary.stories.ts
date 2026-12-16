import type { Meta, StoryObj } from '@storybook/html-vite';
import {
  createIllustratedLesson,
  createLessonCollection,
} from '../../../src/components/logic-library/index.js';
import { compareModes } from '../../lib/stage.js';

const meta: Meta = {
  title: 'Components/Surfaces/Logic Library',
  parameters: { nlStage: 'self', nlTheme: 'moonlit-oxblood' },
};
export default meta;
type Story = StoryObj;

export const Collection: Story = {
  render: (_args, context) =>
    compareModes(context, () =>
      createLessonCollection({
        title: 'Trees & Tents',
        lessons: [{ title: 'Too far from a tree', href: '#worked-example', level: 'Foundation' }],
        emptyText: 'No lessons available.',
      }),
    ),
};

export const Illustrated: Story = {
  render: (_args, context) =>
    compareModes(context, () => {
      // GG-22 r03, teaching-no-adjacent-tree-01. Static Storybook-only snapshot.
      const illustration = document.createElement('div');
      for (const [label, addDeductions] of [
        ['Before', false],
        ['After', true],
      ] as const) {
        const board = document.createElement('table');
        board.createCaption().textContent = label;
        for (const row of [
          ['', '2', '0', '1', '1'],
          ['1', '·', '·', addDeductions ? '⊗' : '·', addDeductions ? '⊗' : '·'],
          ['1', 'T', 'T', '·', '·'],
          ['0', '·', '·', '·', 'T'],
          ['2', '·', 'T', '·', '·'],
        ]) {
          const tr = board.insertRow();
          for (const glyph of row) tr.insertCell().textContent = glyph;
        }
        illustration.append(board);
      }
      const legend = document.createElement('p');
      legend.textContent = 'T Tree · ⊗ New exclusion';
      illustration.append(legend);
      return createIllustratedLesson({
        title: 'Too far from a tree',
        summary: 'Start by looking for spaces that cannot belong to any tree.',
        blocks: [
          {
            kind: 'workedExample',
            example: {
              label: 'Worked example',
              illustration,
              description:
                'Separate worked example. Grid 4 by 4. Row clues: 1; 1; 0; 2. Column clues: 2; 0; 1; 1. Trees: row 2, column 1; row 2, column 2; row 3, column 4; row 4, column 2. Proven starting tents: none. Ruled-out starting spaces: none. New tents: none. New exclusions: row 1, column 3; row 1, column 4.',
              reasoning: [
                'Look at row 1, column 3; row 1, column 4. None has a tree directly above, below, to its left or to its right.',
                'Mark these cells with an X: row 1, column 3; row 1, column 4.',
              ],
            },
          },
        ],
      });
    }),
};

export const Unavailable: Story = {
  render: (_args, context) =>
    compareModes(context, () =>
      createLessonCollection({
        title: 'Logic Library',
        lessons: [],
        emptyText: 'No lessons available.',
      }),
    ),
};
