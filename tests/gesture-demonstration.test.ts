import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createGestureDemonstration,
  GESTURE_DEFAULT_COPY,
  GESTURE_IDS,
} from '../src/projects/grim-glimmer/index.js';

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function mount(options = {}) {
  const demo = createGestureDemonstration(options);
  document.body.append(demo.element);
  const toggle = demo.element.querySelector<HTMLButtonElement>(
    '.nl-grim-glimmer-gestures__toggle',
  )!;
  return { demo, toggle };
}
function stubReducedMotion(initial: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: initial,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    listeners,
    set(value: boolean) {
      query.matches = value;
      listeners.forEach((fn) => fn());
    },
  };
}

describe('content', () => {
  it('demonstrates spread, pinch, two-finger pan and one-finger marking, each described in text', () => {
    const { demo } = mount();
    const items = [...demo.element.querySelectorAll<HTMLElement>('li')];
    expect(items.map((i) => i.dataset.gesture)).toEqual(['spread', 'pinch', 'pan', 'mark']);
    expect(items.map((i) => i.querySelector('h3')!.textContent)).toEqual([
      'Spread to zoom in',
      'Pinch to zoom out',
      'Two fingers to move around',
      'One finger to mark',
    ]);
    for (const [index, id] of GESTURE_IDS.entries())
      expect(items[index]!.querySelector('p')!.textContent).toBe(GESTURE_DEFAULT_COPY[id].text);
    expect(items[0]!.querySelector('p')!.textContent).toMatch(/two fingers.*apart/);
    expect(items[1]!.querySelector('p')!.textContent).toMatch(/two fingers.*together/);
    expect(items[3]!.querySelector('p')!.textContent).toMatch(/Tap a cell/);
  });

  it('hides the pictures from assistive technology and names the section', () => {
    const { demo } = mount();
    for (const figure of demo.element.querySelectorAll('.nl-grim-glimmer-gesture__figure'))
      expect(figure.getAttribute('aria-hidden')).toBe('true');
    expect(demo.element.getAttribute('aria-labelledby')).toBe(demo.element.querySelector('h2')!.id);
  });

  it('draws two fingers for the two-finger gestures and one for marking', () => {
    const { demo } = mount();
    const fingers = (id: string) =>
      demo.element.querySelectorAll(`[data-gesture="${id}"] .nl-grim-glimmer-gesture__finger`)
        .length;
    expect([fingers('spread'), fingers('pinch'), fingers('pan'), fingers('mark')]).toEqual([
      2, 2, 2, 1,
    ]);
  });

  it('spreads fingers apart for zoom in and brings them together for zoom out', () => {
    const { demo } = mount();
    const gap = (id: string, at: 'x0' | 'x1') => {
      const [a, b] = [
        ...demo.element.querySelectorAll<HTMLElement>(
          `[data-gesture="${id}"] .nl-grim-glimmer-gesture__finger`,
        ),
      ].map((f) => parseFloat(f.style.getPropertyValue(`--nl-grim-glimmer-gesture-${at}`)));
      return Math.abs(a! - b!);
    };
    expect(gap('spread', 'x1')).toBeGreaterThan(gap('spread', 'x0'));
    expect(gap('pinch', 'x1')).toBeLessThan(gap('pinch', 'x0'));
  });

  it('can show only the gestures that apply to a board, and overrides copy as text', () => {
    const { demo } = mount({
      gestures: ['mark'],
      copy: { mark: { title: '<i>Mark</i>', text: 'Tap to mark.' } },
    });
    expect(demo.element.querySelectorAll('li')).toHaveLength(1);
    expect(demo.element.querySelector('h3')!.textContent).toBe('<i>Mark</i>');
    expect(demo.element.querySelector('i')).toBeNull();
  });

  it('rejects an empty or repeated gesture list', () => {
    expect(() => createGestureDemonstration({ gestures: [] })).toThrow();
    expect(() => createGestureDemonstration({ gestures: ['pan', 'pan'] })).toThrow();
  });
});

describe('animated and static presentations', () => {
  it('animates by default, with a labelled pause control that stops and resumes motion', () => {
    const { demo, toggle } = mount();
    expect(demo.isStatic).toBe(false);
    expect(demo.element.dataset.static).toBe('false');
    expect(demo.element.dataset.playing).toBe('true');
    expect(toggle.hidden).toBe(false);
    expect(toggle.textContent).toBe('Pause animation');
    toggle.click();
    expect(demo.element.dataset.playing).toBe('false');
    expect(toggle.textContent).toBe('Play animation');
    toggle.click();
    expect(demo.element.dataset.playing).toBe('true');
  });

  it.each([
    ['reducedMotion', { reducedMotion: true }],
    ['animations off', { animations: false }],
    ['static presentation', { presentation: 'static' }],
  ])('uses the static presentation for %s, with no pause control', (_name, options) => {
    const { demo, toggle } = mount(options);
    expect(demo.isStatic).toBe(true);
    expect(demo.element.dataset.static).toBe('true');
    expect(demo.element.dataset.playing).toBe('false');
    expect(toggle.hidden).toBe(true);
    // The same four instructions are still there.
    expect(demo.element.querySelectorAll('li p')).toHaveLength(4);
  });

  it('follows the device reduced-motion preference, including a change while open', () => {
    const motion = stubReducedMotion(true);
    const { demo, toggle } = mount();
    expect(demo.isStatic).toBe(true);
    motion.set(false);
    expect(demo.isStatic).toBe(false);
    expect(toggle.hidden).toBe(false);
    motion.set(true);
    expect(demo.isStatic).toBe(true);
    demo.dispose();
    demo.dispose();
    expect(motion.listeners.size).toBe(0);
  });

  it('draws static arrows from each start to each end for every finger', () => {
    const { demo } = mount({ presentation: 'static' });
    for (const item of demo.element.querySelectorAll('li')) {
      const fingers = item.querySelectorAll('.nl-grim-glimmer-gesture__finger').length;
      expect(item.querySelectorAll('.nl-grim-glimmer-gesture__ghost')).toHaveLength(fingers);
      expect(item.querySelectorAll('.nl-grim-glimmer-gesture__arrows line')).toHaveLength(fingers);
    }
  });
});

describe('pause rule', () => {
  // jsdom does not run CSS animations, so check the rule itself: the animated X marks are on
  // ::before and ::after, which `*` does not match.
  it('pauses pseudo-element animations as well as elements', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'src/projects/grim-glimmer/gesture-demonstration.css'),
      'utf8',
    );
    const rule = /([^{}]*data-playing='false'[^{}]*)\{[^}]*animation-play-state: paused/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule![1]).toContain('*::before');
    expect(rule![1]).toContain('*::after');
  });
});
