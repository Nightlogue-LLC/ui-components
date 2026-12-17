import { createButton, updateButton } from '../../components/button/index.js';
import { uniqueId } from '../../core/id.js';

/**
 * A short instructional presentation of the board's touch gestures, for the tutorial and How to
 * Play. It is a picture and words only: the app owns the real gesture handling (see
 * `createBoardInteractions`), and which gestures apply to a given board. Every gesture is always
 * described in text; the animation is an extra, and a static start-to-end version replaces it for
 * reduced motion, `animations: false`, or `presentation: 'static'`.
 */
export type GestureId = 'spread' | 'pinch' | 'pan' | 'mark';
export const GESTURE_IDS: readonly GestureId[] = ['spread', 'pinch', 'pan', 'mark'];

export interface GestureCopy {
  title: string;
  /** Plain-text instruction. This is the accessible equivalent of the picture. */
  text: string;
}
export const GESTURE_DEFAULT_COPY: Readonly<Record<GestureId, GestureCopy>> = {
  spread: {
    title: 'Spread to zoom in',
    text: 'Touch the board with two fingers and move them apart.',
  },
  pinch: {
    title: 'Pinch to zoom out',
    text: 'Touch the board with two fingers and bring them together.',
  },
  pan: {
    title: 'Two fingers to move around',
    text: 'Drag two fingers across a zoomed board to see another part of it.',
  },
  mark: {
    title: 'One finger to mark',
    text: 'Tap a cell, or drag across several, to mark them with the tool you chose.',
  },
};

export interface GestureDemonstrationOptions {
  /** Which gestures apply to this board, in display order. Default: all four. */
  gestures?: readonly GestureId[];
  /** `static` always shows the start-to-end presentation. Default `animated`. */
  presentation?: 'animated' | 'static';
  /** Honor the app's reduced-motion decision in addition to the device preference. */
  reducedMotion?: boolean;
  /** False honors the app's Animations OFF preference with the static presentation. */
  animations?: boolean;
  title?: string;
  showTitle?: boolean;
  copy?: Partial<Record<GestureId, Partial<GestureCopy>>>;
  /** Labels for the pause control. */
  pauseLabel?: string;
  playLabel?: string;
}
export interface GestureDemonstration {
  element: HTMLElement;
  /** True while the presentation is the static one. */
  readonly isStatic: boolean;
  /** Stops listening for the device reduced-motion preference. Safe to call twice. */
  dispose(): void;
}

/** Coordinates are percentages of a square figure; the board sits inside a 10% inset. */
type Path = readonly [x0: number, y0: number, x1: number, y1: number];
const FINGERS: Record<GestureId, readonly Path[]> = {
  spread: [
    [45, 55, 24, 76],
    [55, 45, 76, 24],
  ],
  pinch: [
    [24, 76, 45, 55],
    [76, 24, 55, 45],
  ],
  pan: [
    [30, 42, 54, 62],
    [48, 36, 72, 56],
  ],
  mark: [[18, 18, 50, 18]],
};
const SVG = 'http://www.w3.org/2000/svg';
const BOARD_CELLS = 25;
/** Cells marked by the one-finger gesture (the first three of row one). */
const MARKED_CELLS: readonly number[] = [0, 1, 2];

function arrows(paths: readonly Path[]): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'nl-grim-glimmer-gesture__arrows');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [x0, y0, x1, y1] of paths) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    // Stop the shaft before the finger so the head stays visible.
    const ux = (x1 - x0) / length;
    const uy = (y1 - y0) / length;
    const tipX = x1 - ux * 9;
    const tipY = y1 - uy * 9;
    const shaft = document.createElementNS(SVG, 'line');
    shaft.setAttribute('x1', String(x0 + ux * 9));
    shaft.setAttribute('y1', String(y0 + uy * 9));
    shaft.setAttribute('x2', String(tipX));
    shaft.setAttribute('y2', String(tipY));
    const head = document.createElementNS(SVG, 'path');
    const px = -uy;
    const py = ux;
    head.setAttribute(
      'd',
      `M${tipX - ux * 5 + px * 4} ${tipY - uy * 5 + py * 4} L${tipX} ${tipY} L${tipX - ux * 5 - px * 4} ${tipY - uy * 5 - py * 4}`,
    );
    svg.append(shaft, head);
  }
  return svg;
}

function figure(id: GestureId): HTMLElement {
  const root = document.createElement('div');
  root.className = 'nl-grim-glimmer-gesture__figure';
  root.setAttribute('aria-hidden', 'true');
  const board = document.createElement('div');
  board.className = 'nl-grim-glimmer-gesture__board';
  for (let i = 0; i < BOARD_CELLS; i += 1) {
    const cell = document.createElement('span');
    cell.className = 'nl-grim-glimmer-gesture__cell';
    const order = id === 'mark' ? MARKED_CELLS.indexOf(i) : -1;
    if (order >= 0) cell.dataset.mark = String(order + 1);
    board.append(cell);
  }
  root.append(board);
  for (const [x0, y0, x1, y1] of FINGERS[id]) {
    const ghost = document.createElement('span');
    ghost.className = 'nl-grim-glimmer-gesture__ghost';
    ghost.style.left = `${x0}%`;
    ghost.style.top = `${y0}%`;
    const finger = document.createElement('span');
    finger.className = 'nl-grim-glimmer-gesture__finger';
    finger.style.setProperty('--nl-grim-glimmer-gesture-x0', `${x0}%`);
    finger.style.setProperty('--nl-grim-glimmer-gesture-y0', `${y0}%`);
    finger.style.setProperty('--nl-grim-glimmer-gesture-x1', `${x1}%`);
    finger.style.setProperty('--nl-grim-glimmer-gesture-y1', `${y1}%`);
    root.append(ghost, finger);
  }
  root.append(arrows(FINGERS[id]));
  return root;
}

export function createGestureDemonstration(
  options: GestureDemonstrationOptions = {},
): GestureDemonstration {
  const ids = options.gestures ?? GESTURE_IDS;
  if (ids.length === 0) throw new Error('Choose at least one gesture to demonstrate');
  if (new Set(ids).size !== ids.length) throw new Error('Each gesture can appear once');
  const root = document.createElement('section');
  root.className = 'nl-grim-glimmer-gestures';
  const heading = document.createElement('h2');
  heading.className = 'nl-grim-glimmer-gestures__title';
  heading.id = uniqueId('nl-gestures-title');
  heading.textContent = options.title ?? 'Touch gestures';
  if (options.showTitle === false) root.setAttribute('aria-label', heading.textContent);
  else root.setAttribute('aria-labelledby', heading.id);

  const list = document.createElement('ul');
  list.className = 'nl-grim-glimmer-gestures__list';
  for (const id of ids) {
    const copy = { ...GESTURE_DEFAULT_COPY[id], ...options.copy?.[id] };
    const item = document.createElement('li');
    item.className = 'nl-grim-glimmer-gesture';
    item.dataset.gesture = id;
    const title = document.createElement('h3');
    title.className = 'nl-grim-glimmer-gesture__title';
    title.textContent = copy.title;
    const text = document.createElement('p');
    text.className = 'nl-grim-glimmer-gesture__text';
    text.textContent = copy.text;
    item.append(figure(id), title, text);
    list.append(item);
  }

  let playing = true;
  const toggle = createButton({
    label: options.pauseLabel ?? 'Pause animation',
    variant: 'ghost',
    onClick: () => {
      playing = !playing;
      paint();
    },
  });
  toggle.classList.add('nl-grim-glimmer-gestures__toggle');
  root.append(...(options.showTitle === false ? [] : [heading]), list, toggle);

  const query =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : undefined;
  let isStatic = false;
  function paint() {
    isStatic =
      options.presentation === 'static' ||
      options.reducedMotion === true ||
      options.animations === false ||
      query?.matches === true;
    root.dataset.static = String(isStatic);
    root.dataset.playing = String(!isStatic && playing);
    toggle.hidden = isStatic;
    updateButton(toggle, {
      label: playing
        ? (options.pauseLabel ?? 'Pause animation')
        : (options.playLabel ?? 'Play animation'),
      variant: 'ghost',
    });
  }
  query?.addEventListener?.('change', paint);
  paint();
  return {
    element: root,
    get isStatic() {
      return isStatic;
    },
    dispose() {
      query?.removeEventListener?.('change', paint);
    },
  };
}
