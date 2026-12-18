import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/html-vite';

/**
 * Boska (Arcanthology wordmark/headings) is licensed under the ITF FFL 2.0, which forbids
 * distributing it through this public repository. A developer with a licensed copy may place it at
 * `.private-fonts/Boska-Medium.woff2` (git-ignored) to see real headings in a LOCAL build. CI never
 * loads it. Without it, headings use the generic serif fallback. See
 * src/themes/moonlit-oxblood/fonts/README.md.
 */
const privateFonts = fileURLToPath(new URL('../.private-fonts/', import.meta.url));
const privateBoska = !process.env.CI && existsSync(`${privateFonts}Boska-Medium.woff2`);
const boskaFace = `<style data-private-font="boska">@font-face{font-family:'GG Boska';font-style:normal;font-weight:500;font-display:swap;src:url('./private-fonts/Boska-Medium.woff2') format('woff2');}</style>`;

/**
 * Storybook (HTML + Vite) is the development and documentation catalog for the components.
 * It is a DEVELOPMENT tool only: nothing here is part of the published package, and the package
 * keeps zero runtime dependencies. Components stay plain TypeScript DOM factories + CSS; the HTML
 * framework renders the DOM nodes our stories return, so no React/Vue/web-component layer is added.
 */
const config: StorybookConfig = {
  // Sidebar structure comes from each story's `title` (see stories/ and docs/storybook.md).
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.ts'],
  // Deliberately small addon set: docs (autodocs + MDX) and accessibility checks.
  // Controls, actions, viewport and interactions are part of Storybook core.
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/html-vite',
    // Storybook gets its own Vite config so it never inherits another tool's settings.
    options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
  },
  staticDirs: privateBoska ? [{ from: '../.private-fonts', to: '/private-fonts' }] : [],
  previewHead: (head) => (privateBoska ? `${head}${boskaFace}` : head),
  core: {
    // No anonymous usage telemetry, no "what's new" fetches from this internal tool.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
};

export default config;
