export interface LessonLink {
  readonly title: string;
  readonly href: string;
  readonly summary?: string;
  readonly level?: string;
}

export interface LessonCollectionOptions {
  readonly title: string;
  readonly lessons: readonly LessonLink[];
  readonly emptyText: string;
}

export interface WorkedExampleOptions {
  readonly label: string;
  readonly description: string;
  readonly reasoning: readonly string[];
  /** Supply an illustration, not an interactive puzzle or focusable controls. */
  readonly illustration: HTMLElement;
  readonly note?: string;
}

export type LessonBlock =
  | { readonly kind: 'paragraph' | 'callout'; readonly text: string }
  | { readonly kind: 'workedExample'; readonly example: WorkedExampleOptions };

export interface IllustratedLessonOptions {
  readonly title: string;
  readonly summary: string;
  readonly blocks: readonly LessonBlock[];
  readonly level?: string;
  readonly limitations?: string;
  readonly prerequisites?: readonly LessonLink[];
  readonly prerequisitesLabel?: string;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function links(items: readonly LessonLink[]): HTMLUListElement {
  const list = element('ul');
  for (const item of items) {
    const row = element('li');
    const link = element('a', item.title);
    link.setAttribute('href', item.href);
    row.append(link);
    if (item.level) row.append(element('p', item.level));
    if (item.summary) row.append(element('p', item.summary));
    list.append(row);
  }
  return list;
}

export function createLessonCollection(options: LessonCollectionOptions): HTMLElement {
  const section = element('section');
  section.className = 'nl-logic-library';
  section.append(element('h2', options.title));
  section.append(options.lessons.length ? links(options.lessons) : element('p', options.emptyText));
  return section;
}

export function createWorkedExample(options: WorkedExampleOptions): HTMLElement {
  const figure = element('figure');
  figure.className = 'nl-logic-library__example';
  const caption = element('figcaption', options.label);
  const art = element('div');
  art.className = 'nl-logic-library__illustration';
  art.inert = true;
  art.setAttribute('aria-hidden', 'true');
  art.append(options.illustration);
  const steps = element('ol');
  for (const step of options.reasoning) steps.append(element('li', step));
  figure.append(caption, art, element('p', options.description), steps);
  if (options.note) figure.append(element('p', options.note));
  return figure;
}

export function createIllustratedLesson(options: IllustratedLessonOptions): HTMLElement {
  const article = element('article');
  article.className = 'nl-logic-library';
  article.append(element('h2', options.title), element('p', options.summary));
  if (options.level) article.append(element('p', options.level));
  if (options.prerequisites?.length && options.prerequisitesLabel) {
    article.append(element('h3', options.prerequisitesLabel), links(options.prerequisites));
  }
  for (const block of options.blocks) {
    if (block.kind === 'workedExample') {
      article.append(createWorkedExample(block.example));
    } else {
      const paragraph = element('p', block.text);
      if (block.kind === 'callout') paragraph.className = 'nl-logic-library__callout';
      article.append(paragraph);
    }
  }
  if (options.limitations) article.append(element('p', options.limitations));
  return article;
}
