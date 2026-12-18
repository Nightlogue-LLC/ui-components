import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/html-vite';

/**
 * Boska 500 (Arcanthology wordmark/headings, ITF FFL 2.0) is a STORYBOOK-ONLY asset. Its committed
 * home is `.storybook/static/fonts/Boska-Medium.woff2`, outside `src/`, so `scripts/build.mjs` never
 * copies it into `dist/` and the npm package never contains it. The hosted catalog is protected by
 * Cloudflare Access, which is what keeps the file private (docs/storybook-cloudflare.md).
 *
 * `staticDirs` serves `.storybook/static/` at the site root, so the file is at `/fonts/…`. The face
 * is declared here, in the preview head, with a root-relative URL (no Vite processing, no network
 * URL). It is declared only when the file is in the checkout: without it, headings use the theme's
 * serif fallback and the build still succeeds.
 */
const boskaFile = fileURLToPath(new URL('./static/fonts/Boska-Medium.woff2', import.meta.url));
const hasBoska = existsSync(boskaFile);
const boskaFace = `<style data-storybook-font="boska">@font-face{font-family:'GG Boska';font-style:normal;font-weight:500;font-display:swap;src:url('/fonts/Boska-Medium.woff2') format('woff2');}</style>`;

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
  // Storybook-only static files (served at the site root; never part of the package).
  staticDirs: ['./static'],
  previewHead: (head) => (hasBoska ? `${head}${boskaFace}` : head),
  core: {
    // No anonymous usage telemetry, no "what's new" fetches from this internal tool.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
};

export default config;
