import type { Meta, StoryObj } from '@storybook/html-vite';
import { createWordmark } from '../../../src/projects/grim-glimmer/index.js';
import { el } from '../../lib/dom.js';
import { compareModes } from '../../lib/stage.js';
import { THEME } from './shared.js';
import './brand-identity.css';

const meta = {
  title: 'Projects/Arcanthology/Brand Identity',
  parameters: {
    nlTheme: THEME,
    docs: {
      description: {
        component: `Approved Arcanthology identity (2026-12-17): **wordmark and headings in Boska 500, body and
functional text in Red Hat Display 400**, on the existing Moonlit Oxblood light and dark modes.

- The wordmark and lockup are \`createWordmark()\` from \`projects/grim-glimmer\`: outlined vector art in
  \`currentColor\`, so they look identical with or without the Boska file and never distort.
- **Boska is never in the npm package** (ITF FFL 2.0). Storybook serves the original file committed at
  \`.storybook/static/fonts/Boska-Medium.woff2\` (the hosted build is protected by Cloudflare Access), and
  the app declares its own \`GG Boska\` face. Without that file, headings fall back to the generic serif. The *Font loading* panel reports what this build actually loaded.
- The 600 weight of Red Hat Display carries the theme's existing emphasis role (buttons, small labels).

Specimen text below is placeholder copy for type inspection, not approved product copy.`,
      },
    },
  },
  render: () => document.createElement('div'),
} satisfies Meta;
export default meta;
type Story = StoryObj;

const FACES = [
  {
    label: 'Boska 500 (wordmark, headings)',
    family: 'GG Boska',
    weight: '500',
    sample: 'Arcanthology',
  },
  {
    label: 'Red Hat Display 400 (body)',
    family: 'GG Red Hat Display',
    weight: '400',
    sample: 'Puzzle',
  },
  {
    label: 'Red Hat Display 600 (emphasis)',
    family: 'GG Red Hat Display',
    weight: '600',
    sample: 'Play',
  },
] as const;

/** Reports which faces this build really loaded (not just which are declared). */
function fontStatus(): HTMLElement {
  const list = el('dl', { className: 'sb-arc-fonts' });
  const root = el('section', { className: 'sb-arc-panel' }, [
    el('h2', { className: 'sb-arc-panel__title', text: 'Font loading' }),
    list,
  ]);
  const rows = FACES.map((face) => {
    const value = el('dd', { text: 'Checking…' });
    value.dataset.fontStatus = 'pending';
    list.append(el('dt', { text: face.label }), value);
    return { face, value };
  });
  void (async () => {
    for (const { face, value } of rows) {
      try {
        await document.fonts.load(`${face.weight} 1em "${face.family}"`, face.sample);
      } catch {
        // reported below as not loaded
      }
      const loaded = [...document.fonts].some(
        (f) =>
          f.family.replace(/["']/g, '') === face.family &&
          String(f.weight) === face.weight &&
          f.status === 'loaded',
      );
      value.dataset.fontStatus = loaded ? 'loaded' : 'unavailable';
      value.textContent = loaded
        ? 'Loaded from a local file'
        : face.family === 'GG Boska'
          ? 'Not in this build (licensed private layer); headings use the serif fallback'
          : 'Not loaded';
    }
  })();
  return root;
}

function identity(): HTMLElement {
  return el('div', { className: 'sb-arc-brand' }, [
    el('section', { className: 'sb-arc-panel' }, [
      el('h2', { className: 'sb-arc-panel__title', text: 'Lockup' }),
      el('div', { className: 'sb-arc-lockup' }, [createWordmark({ subline: true })]),
    ]),
    el('section', { className: 'sb-arc-panel' }, [
      el('h2', { className: 'sb-arc-panel__title', text: 'Wordmark' }),
      el('div', { className: 'sb-arc-lockup' }, [createWordmark()]),
    ]),
    el('section', { className: 'sb-arc-panel' }, [
      el('h2', { className: 'sb-arc-panel__title', text: 'Scaling (uniform, never stretched)' }),
      ...[120, 200, 280].map((width) => {
        const box = el('div', { className: 'sb-arc-scale' }, [
          createWordmark({ label: `Arcanthology at ${width}px` }),
        ]);
        box.style.width = `${width}px`;
        return el('div', { className: 'sb-arc-scale-row' }, [
          el('span', { className: 'sb-arc-caption', text: `${width}px` }),
          box,
        ]);
      }),
    ]),
    el('section', { className: 'sb-arc-panel' }, [
      el('h2', { className: 'sb-arc-panel__title', text: 'Typography' }),
      el('p', { className: 'nl-grim-glimmer-eyebrow', text: 'Small label · Red Hat Display 600' }),
      el('h1', {
        className: 'nl-grim-glimmer-heading nl-grim-glimmer-heading--lg',
        text: 'Choose a puzzle',
      }),
      el('h3', { className: 'nl-grim-glimmer-heading', text: 'Trees & Tents' }),
      el('h4', {
        className: 'nl-grim-glimmer-heading nl-grim-glimmer-heading--sm',
        text: 'Heading small · Boska 500',
      }),
      el('p', {
        className: 'sb-arc-body',
        text: 'Body text in Red Hat Display 400. The quick brown fox jumps over the lazy dog. 0123456789',
      }),
      el('p', {
        className: 'sb-arc-body sb-arc-body--strong',
        text: 'Emphasis in Red Hat Display 600',
      }),
    ]),
    fontStatus(),
  ]);
}

/** One theme stage, light or dark from the toolbar. Use the viewport toolbar for 360/390px. */
export const Overview: Story = { render: () => identity() };

/** Light and dark side by side. */
export const LightAndDark: Story = {
  render: (_args, context) => compareModes(context, () => identity(), { theme: THEME }),
};
