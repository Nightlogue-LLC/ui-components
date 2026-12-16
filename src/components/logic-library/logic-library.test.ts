// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createIllustratedLesson, createLessonCollection, createWorkedExample } from './index.js';

describe('illustrated Logic Library', () => {
  it('renders app-supplied course routes as keyboard-accessible links', () => {
    const view = createLessonCollection({
      title: 'Colección',
      lessons: [{ title: 'Primera lección', href: '/lesson/1', level: 'Inicial' }],
      emptyText: 'Sin lecciones',
    });
    expect(view.querySelector('a')?.getAttribute('href')).toBe('/lesson/1');
    expect(view.textContent).toContain('Inicial');
  });

  it('honors the localized empty or unavailable copy', () => {
    expect(
      createLessonCollection({ title: 'Colección', lessons: [], emptyText: 'Sin lecciones' })
        .textContent,
    ).toBe('ColecciónSin lecciones');
  });

  it('renders a noninteractive illustration alongside a complete text alternative', () => {
    const illustration = document.createElement('div');
    const example = createWorkedExample({
      label: 'Example',
      description: 'New exclusion: row 1, column 2.',
      illustration,
      reasoning: ['First deduction', 'Second deduction'],
    });
    const art = illustration.parentElement;
    expect(art?.getAttribute('aria-hidden')).toBe('true');
    expect(art?.inert).toBe(true);
    expect(example.querySelectorAll('ol li')).toHaveLength(2);
    expect(example.textContent).toContain('New exclusion: row 1, column 2.');
  });

  it('keeps lesson block order and inserts plain text instead of markup', () => {
    const lesson = createIllustratedLesson({
      title: 'First lesson',
      summary: 'Summary',
      limitations: 'Known limits',
      blocks: [
        { kind: 'paragraph', text: '<strong>plain</strong>' },
        { kind: 'callout', text: 'Remember' },
      ],
    });
    expect(lesson.querySelector('strong')).toBeNull();
    expect(lesson.textContent).toContain('<strong>plain</strong>RememberKnown limits');
  });
});
