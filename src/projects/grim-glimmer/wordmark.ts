// Arcanthology wordmark (approved 2026-12-17): the product name set in Boska 500, optionally with
// the existing "Puzzle Collection" subline set in Red Hat Display 400.
//
// The letters are pre-outlined vector paths (see wordmark-paths.ts), so the wordmark looks the
// same with or without the Boska font file and never depends on font loading. It is drawn in
// `currentColor`, so the theme's text color gives the light and dark versions; there is no
// separate raster per mode. The SVG scales uniformly (it is never stretched or squeezed): give the
// element a width and the height follows the aspect ratio.
import {
  ARCANTHOLOGY_NAME,
  ARCANTHOLOGY_SUBLINE,
  wordmarkLockupViewBox,
  wordmarkNamePath,
  wordmarkNameViewBox,
  wordmarkSublinePath,
} from './wordmark-paths.js';

export { ARCANTHOLOGY_NAME, ARCANTHOLOGY_SUBLINE };

export interface WordmarkOptions {
  /** Include the "Puzzle Collection" subline under the name. Default false. */
  subline?: boolean;
  /**
   * Accessible name. Defaults to "Arcanthology", or "Arcanthology — Puzzle Collection" with the
   * subline. A blank label throws.
   */
  label?: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Creates the Arcanthology wordmark as a single image (`role="img"`) with an accessible name.
 * The outline paths are decorative; screen readers read only the label.
 */
export function createWordmark(options: WordmarkOptions = {}): HTMLElement {
  const subline = options.subline === true;
  const label =
    options.label ??
    (subline ? `${ARCANTHOLOGY_NAME} — ${ARCANTHOLOGY_SUBLINE}` : ARCANTHOLOGY_NAME);
  if (!label.trim()) throw new Error('createWordmark: label must not be blank');

  const root = document.createElement('div');
  root.className = 'nl-grim-glimmer-wordmark';
  if (subline) root.classList.add('nl-grim-glimmer-wordmark--lockup');
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', label);

  const svg = document.createElementNS(SVG_NS, 'svg');
  const box = subline ? wordmarkLockupViewBox : wordmarkNameViewBox;
  svg.setAttribute('viewBox', box.join(' '));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('fill', 'currentColor');
  // Uniform scaling only: the type is never distorted to fit a box.
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  const paths = subline ? [wordmarkNamePath, wordmarkSublinePath] : [wordmarkNamePath];
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  root.append(svg);
  return root;
}
