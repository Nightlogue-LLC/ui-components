import { describe, expect, it } from 'vitest';
import { ARCANTHOLOGY_NAME, createWordmark } from './wordmark.js';
import { wordmarkLockupViewBox, wordmarkNameViewBox } from './wordmark-paths.js';

describe('createWordmark', () => {
  it('is one image named "Arcanthology", drawn in currentColor', () => {
    const mark = createWordmark();
    expect(ARCANTHOLOGY_NAME).toBe('Arcanthology');
    expect(mark.getAttribute('role')).toBe('img');
    expect(mark.getAttribute('aria-label')).toBe('Arcanthology');
    expect(mark.classList.contains('nl-grim-glimmer-wordmark')).toBe(true);
    const svg = mark.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('fill')).toBe('currentColor');
    expect(svg.getAttribute('viewBox')).toBe(wordmarkNameViewBox.join(' '));
    expect(svg.querySelectorAll('path')).toHaveLength(1);
    expect(mark.querySelector('image, text')).toBeNull();
  });

  it('adds the existing subline in the lockup and names it', () => {
    const mark = createWordmark({ subline: true });
    expect(mark.getAttribute('aria-label')).toBe('Arcanthology — Puzzle Collection');
    expect(mark.classList.contains('nl-grim-glimmer-wordmark--lockup')).toBe(true);
    expect(mark.querySelector('svg')!.getAttribute('viewBox')).toBe(
      wordmarkLockupViewBox.join(' '),
    );
    expect(mark.querySelectorAll('path')).toHaveLength(2);
  });

  it('scales uniformly and never stretches the type', () => {
    expect(createWordmark().querySelector('svg')!.getAttribute('preserveAspectRatio')).toBe(
      'xMidYMid meet',
    );
  });

  it('accepts a localized label and rejects a blank one', () => {
    expect(createWordmark({ label: 'Arcanthology home' }).getAttribute('aria-label')).toBe(
      'Arcanthology home',
    );
    expect(() => createWordmark({ label: '  ' })).toThrow(/blank/);
  });

  it('never contains the former product name', () => {
    const html = createWordmark({ subline: true }).outerHTML;
    expect(html).not.toMatch(/grim\s*(&|&amp;|and)\s*glimmer/i);
  });
});
