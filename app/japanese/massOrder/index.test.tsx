/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import MassOrderPage, { DISPLAY_SETTINGS_KEY, FONT_SIZE_KEY, navItems, isNumberedHeading, isResponseText, splitSpeaker, stripHeadingDashes } from './index';
import orderOfMass from './order_of_mass';
import { furiganaToKanji } from '../shared/furiganaText';

const lineTexts = (el: Element) => Array.from(el.querySelectorAll('.parallel-text-line')).map((p) => p.textContent);
const allFurigana = orderOfMass.furigana.flat(2);
const allEnglish = orderOfMass.english.flat(2);
const displayedEnglish = allEnglish.map((line) => (line.startsWith('---') ? stripHeadingDashes(line) : line));
const subsectionsFurigana = orderOfMass.furigana.flat();
const sectionCount = orderOfMass.furigana.length;
const viewCount = subsectionsFurigana.length;
// Columns of the given channel index, one per subsection view.
const channelColumns = (container: Element, channel: number) =>
  Array.from(container.querySelectorAll('.parallel-text')).map((view) => view.querySelectorAll('.parallel-text-column')[channel]);

describe('order of mass data', () => {
  it('has the same sections in both languages', () => {
    expect(sectionCount).toBeGreaterThan(1);
    expect(orderOfMass.english).toHaveLength(sectionCount);
  });

  it('has the same subsections and line counts in both languages', () => {
    const shape = (sections: string[][][]) => sections.map((subs) => subs.map((lines) => lines.length));
    expect(shape(orderOfMass.english)).toEqual(shape(orderOfMass.furigana));
  });

  it('starts every subsection with a heading', () => {
    orderOfMass.furigana.forEach((subs, s) => {
      subs.forEach((lines, sub) => {
        const en = orderOfMass.english[s][sub];
        expect({ s, sub, jp: lines[0].startsWith('---'), en: en[0].startsWith('---') }).toEqual({ s, sub, jp: true, en: true });
      });
    });
  });

  it('has section separators on the same lines in both languages', () => {
    allFurigana.forEach((line, i) => {
      expect({ i, separator: line.startsWith('---') }).toEqual({
        i,
        separator: allEnglish[i].startsWith('---'),
      });
    });
  });
});

describe('section navigator items', () => {
  it('lists each section heading followed by its subsection headings', () => {
    const expected = orderOfMass.english.flatMap((subs) =>
      subs.flatMap((lines) => lines.filter((l) => l.startsWith('---')).map(stripHeadingDashes)),
    );
    expect(navItems.map((item) => item.labelEn)).toEqual(expected);
    expect(navItems.filter((item) => item.level === 'section')).toHaveLength(sectionCount);
    expect(navItems[0]).toMatchObject({ level: 'section', labelEn: 'THE INTRODUCTORY RITES', label: '開祭' });
    expect(navItems[1]).toMatchObject({ level: 'subsection', labelEn: '1. Entrance Song', label: '1 入祭の歌' });
  });

  it('points at elements on the page', () => {
    const { container } = render(<MassOrderPage />);
    navItems.forEach((item) => expect(container.querySelector(`#${item.id}`)).not.toBeNull());
    expect(new Set(navItems.map((item) => item.id)).size).toBe(navItems.length);
  });
});

// The display checkboxes and text size are inside the gear menu next to the section navigator.
const openSettings = () => fireEvent.click(screen.getByRole('button', { name: 'Display settings' }));

describe('MassOrderPage', () => {
  // Line 1 of the "2. Greeting" subsection.
  const englishLine = orderOfMass.english[0][1][1];
  const kanjiLine = furiganaToKanji(orderOfMass.furigana[0][1][1]);

  beforeEach(() => window.localStorage.clear());

  it('defaults to Furigana and English side by side', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();

    expect(screen.getByLabelText('Furigana')).toBeChecked();
    expect(screen.getByLabelText('Japanese')).not.toBeChecked();
    expect(screen.getByLabelText('English')).toBeChecked();
    expect(screen.getByLabelText('Line by line')).not.toBeChecked();

    expect(container.querySelectorAll('.mass-order-section')).toHaveLength(sectionCount);
    expect(container.querySelectorAll('.parallel-text')).toHaveLength(viewCount);
    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(viewCount * 2);
    channelColumns(container, 0).forEach((col, v) => {
      expect(col.querySelectorAll('.parallel-text-line')).toHaveLength(subsectionsFurigana[v].length);
    });
    expect(channelColumns(container, 0)[1].querySelectorAll('ruby').length).toBeGreaterThan(0);
    expect(channelColumns(container, 1).flatMap(lineTexts)).toEqual(displayedEnglish);
  });

  it('aligns every line across the side by side columns', () => {
    const { container } = render(<MassOrderPage />);
    const views = container.querySelectorAll('.parallel-text-columns');
    expect(views).toHaveLength(viewCount);
    views.forEach((view, v) => {
      expect(view).toHaveClass('parallel-text-columns--aligned');
      expect((view as HTMLElement).style.getPropertyValue('--parallel-text-rows')).toBe(String(subsectionsFurigana[v].length));
    });
  });

  it('shows the Japanese column without furigana readings when checked', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();
    fireEvent.click(screen.getByLabelText('Japanese'));

    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(viewCount * 3);
    const jpColumns = channelColumns(container, 1);
    expect(lineTexts(jpColumns[1])[1]).toBe(kanjiLine);
    jpColumns.forEach((col) => expect(col.querySelectorAll('ruby')).toHaveLength(0));
  });

  it('hides the English column when unchecked', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();
    fireEvent.click(screen.getByLabelText('English'));

    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(viewCount);
    expect(container.textContent).not.toContain(englishLine);
  });

  it('interleaves the languages per line in line by line mode', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();
    fireEvent.click(screen.getByLabelText('Line by line'));

    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);
    const groups = container.querySelectorAll('.parallel-text-group');
    expect(groups).toHaveLength(allFurigana.length);
    const group = groups[3].querySelectorAll('.parallel-text-line');
    expect(group).toHaveLength(2);
    expect(group[0].querySelector('ruby')).not.toBeNull();
    expect(group[1].textContent).toBe(englishLine);
  });

  it('marks section headings as separators', () => {
    const { container } = render(<MassOrderPage />);
    const separatorCount = allFurigana.filter((l) => l.startsWith('---')).length;
    expect(container.querySelectorAll('.parallel-text-separator')).toHaveLength(separatorCount * 2);
  });

  it('shows headings without dashes', () => {
    const { container } = render(<MassOrderPage />);
    container.querySelectorAll('.parallel-text-separator').forEach((p) => {
      expect(p.textContent).not.toMatch(/^-|-$/);
    });
    expect(screen.getByText('THE LITURGY OF THE WORD')).toHaveClass('parallel-text-separator');
  });

  it('marks only the first heading of each section as a section heading', () => {
    const { container } = render(<MassOrderPage />);
    const sectionsEl = container.querySelectorAll('.mass-order-section');
    sectionsEl.forEach((section, s) => {
      const headings = section.querySelectorAll('.mass-order-section-heading');
      // One per channel (furigana + English), both the first line of the section's first view.
      expect(headings).toHaveLength(2);
      const firstLines = Array.from(section.querySelector('.parallel-text')!.querySelectorAll('.parallel-text-column')).map(
        (col) => col.querySelector('.parallel-text-line'),
      );
      expect(Array.from(headings)).toEqual(firstLines);
      expect(headings[1].textContent).toBe(stripHeadingDashes(orderOfMass.english[s][0][0]));
    });
    expect(screen.getByText('7. First Reading')).not.toHaveClass('mass-order-section-heading');
  });

  it('puts a divider above every section after the first', () => {
    const { container } = render(<MassOrderPage />);
    const sectionsEl = Array.from(container.querySelectorAll('.mass-order-section'));
    expect(sectionsEl[0].querySelector('.mass-order-section-divider')).toBeNull();
    sectionsEl.slice(1).forEach((section) => {
      expect(section.firstElementChild).toHaveClass('mass-order-section-divider');
    });
  });

  it('enlarges only numbered subsection headings', () => {
    expect(isNumberedHeading('7 第一（だいいち）朗読（ろうどく）')).toBe(true);
    expect(isNumberedHeading('7. First Reading')).toBe(true);
    expect(isNumberedHeading('Sign of the Cross')).toBe(false);

    const { container } = render(<MassOrderPage />);
    const numbered = allFurigana.filter((l) => l.startsWith('---') && isNumberedHeading(stripHeadingDashes(l))).length;
    expect(numbered).toBeGreaterThan(0);
    expect(container.querySelectorAll('.mass-order-numbered-heading')).toHaveLength(numbered * 2);
    expect(screen.getByText('7. First Reading')).toHaveClass('mass-order-numbered-heading');
    expect(screen.getByText('Sign of the Cross')).not.toHaveClass('mass-order-numbered-heading');
    expect(screen.getByText('THE LITURGY OF THE WORD')).not.toHaveClass('mass-order-numbered-heading');
  });

  it('starts each sentence on a new line when checked', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();
    expect(screen.getByLabelText('New line per sentence')).not.toBeChecked();
    const brCount = () => container.querySelectorAll('.parallel-text-line br:not(.furiganaRuby_linebreak)').length;
    const furiganaBrCount = () => container.querySelectorAll('.furiganaRuby_linebreak').length;
    expect(brCount()).toBe(0);
    expect(furiganaBrCount()).toBe(0);

    fireEvent.click(screen.getByLabelText('New line per sentence'));
    fireEvent.click(screen.getByLabelText('Japanese'));
    expect(furiganaBrCount()).toBeGreaterThan(0);
    // The kanji column breaks in the same places as the furigana column.
    const jpBreaks = channelColumns(container, 1).reduce((n, col) => n + col.querySelectorAll('br').length, 0);
    expect(jpBreaks).toBe(furiganaBrCount());
    const enBreaks = channelColumns(container, 2).reduce((n, col) => n + col.querySelectorAll('br').length, 0);
    expect(enBreaks).toBeGreaterThan(0);
    // Headings such as "7. First Reading" are not split.
    container.querySelectorAll('.parallel-text-separator').forEach((p) => expect(p.querySelector('br')).toBeNull());
    expect(screen.getByText('7. First Reading')).toHaveClass('parallel-text-separator');
    // Text is unchanged apart from the dropped spaces between sentences.
    expect(channelColumns(container, 2).flatMap(lineTexts).join('').replace(/\s/g, '')).toBe(
      displayedEnglish.join('').replace(/\s/g, ''),
    );
  });

  it('splits off speaker labels', () => {
    expect(splitSpeaker('司：主（しゅ）は皆（みな）さんとともに。')).toEqual(['司：', '主（しゅ）は皆（みな）さんとともに。']);
    expect(splitSpeaker('会：アーメン。')).toEqual(['会：', 'アーメン。']);
    expect(splitSpeaker('先：主のお告げを受けて')).toEqual(['先：', '主のお告げを受けて']);
    for (const label of ['A:', 'P:', 'V:', 'R:']) {
      expect(splitSpeaker(`${label} Amen.`)).toEqual([label, ' Amen.']);
    }
    expect(splitSpeaker('Amen. P: not a label')).toEqual(['', 'Amen. P: not a label']);
  });

  it('bolds speaker labels in every channel', () => {
    const { container } = render(<MassOrderPage />);
    openSettings();
    fireEvent.click(screen.getByLabelText('Japanese'));
    fireEvent.click(screen.getByLabelText('New line per sentence'));
    const labelled = (lines: string[]) => lines.filter((l) => splitSpeaker(l)[0]).length;
    const jpLabelled = labelled(allFurigana);
    expect(jpLabelled).toBeGreaterThan(0);
    for (const [channel, count] of [[0, jpLabelled], [1, jpLabelled], [2, labelled(allEnglish)]] as const) {
      const speakers = channelColumns(container, channel).flatMap((col) => Array.from(col.querySelectorAll('strong.mass-order-speaker')));
      expect(speakers).toHaveLength(count);
    }
    // "2. Greeting": "司：…" / "P: In the name of the Father…" with the rest of the line unchanged.
    const furiganaLine = channelColumns(container, 0)[1].querySelectorAll('.parallel-text-line')[1];
    expect(furiganaLine.querySelector('strong')!.textContent).toBe('司：');
    expect(furiganaLine.querySelector('strong')).toBe(furiganaLine.firstChild);
    const englishLine = channelColumns(container, 2)[1].querySelectorAll('.parallel-text-line')[1];
    expect(englishLine.querySelector('strong')!.textContent).toBe('P:');
    expect(englishLine.textContent).toBe(orderOfMass.english[0][1][1]);
  });

  it('detects congregation response prefixes', () => {
    expect(isResponseText('会：アーメン。')).toBe(true);
    expect(isResponseText('A: Amen.')).toBe(true);
    expect(isResponseText('R: Thanks be to God.')).toBe(true);
    expect(isResponseText('司：主（しゅ）は皆（みな）さんとともに。')).toBe(false);
    expect(isResponseText('P: The Lord be with you.')).toBe(false);
    expect(isResponseText('Amen. A: not a prefix')).toBe(false);
  });

  it('tints congregation response lines in every channel', () => {
    const { container } = render(<MassOrderPage />);
    const expected = allFurigana.filter((jp, i) => isResponseText(jp) || isResponseText(allEnglish[i])).length;
    expect(expected).toBeGreaterThan(0);
    expect(container.querySelectorAll('.mass-order-response')).toHaveLength(expected * 2);
    container.querySelectorAll('.mass-order-response').forEach((p) => {
      expect(p).not.toHaveClass('parallel-text-separator');
    });
    // Line 2 of "2. Greeting" is "会：アーメン。" / "A: Amen."
    channelColumns(container, 1).slice(1, 2).forEach((col) => {
      const lines = col.querySelectorAll('.parallel-text-line');
      expect(lines[1]).not.toHaveClass('mass-order-response');
      expect(lines[2]).toHaveClass('mass-order-response');
    });
  });

  it('shows a section navigator under the controls divider', () => {
    const { container } = render(<MassOrderPage />);
    const divider = container.querySelector('.japanese-controls-divider')!;
    expect(divider.nextElementSibling).toHaveClass('mass-section-nav', 'mass-section-nav--inline');
    expect(container.querySelectorAll('.mass-section-nav')).toHaveLength(1);
  });

  it('puts the display settings behind a gear to the right of the section navigator', () => {
    const { container } = render(<MassOrderPage />);
    // Nothing but the title above the divider.
    expect(screen.queryByLabelText('Furigana')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Increase text size')).not.toBeInTheDocument();
    const nav = container.querySelector('.mass-section-nav--inline')!;
    const gear = screen.getByRole('button', { name: 'Display settings' });
    expect(nav.lastElementChild).toContainElement(gear);
    expect(nav.querySelector('nav')!.nextElementSibling).toContainElement(gear);

    openSettings();
    ['Furigana', 'Japanese', 'English', 'Line by line', 'New line per sentence'].forEach((label) =>
      expect(screen.getByLabelText(label)).toBeInTheDocument(),
    );
    expect(screen.getByLabelText('Increase text size')).toBeInTheDocument();
  });

  it('keeps the gear in the fixed navigator once scrolled', () => {
    const { container } = render(<MassOrderPage />);
    Object.defineProperty(window, 'scrollY', { value: 500, writable: true, configurable: true });
    act(() => window.dispatchEvent(new Event('scroll')));
    const fixed = container.querySelector('.mass-section-nav--fixed') as HTMLElement;
    const gear = within(fixed).getByRole('button', { name: 'Display settings' });
    fireEvent.click(gear);
    fireEvent.click(within(fixed).getByLabelText('English'));
    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(viewCount);
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
    act(() => window.dispatchEvent(new Event('scroll')));
  });

  it('adds a fixed section navigator and back-to-top button once scrolled', () => {
    const { container } = render(<MassOrderPage />);
    expect(container.querySelector('.mass-section-nav--fixed')).toBeNull();
    expect(screen.queryByLabelText('Scroll to top')).not.toBeInTheDocument();

    Object.defineProperty(window, 'scrollY', { value: 500, writable: true, configurable: true });
    act(() => window.dispatchEvent(new Event('scroll')));
    expect(container.querySelector('.mass-section-nav--fixed')).not.toBeNull();
    expect(screen.getByLabelText('Scroll to top')).toBeInTheDocument();
    // The inline navigator is hidden but stays in place, so the content doesn't move.
    const inline = container.querySelector('.mass-section-nav--inline')!;
    expect(inline).toHaveClass('mass-section-nav--hidden');
    expect(inline).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.japanese-controls-divider')!.nextElementSibling).toBe(inline);

    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
    act(() => window.dispatchEvent(new Event('scroll')));
    expect(container.querySelector('.mass-section-nav--fixed')).toBeNull();
    expect(inline).not.toHaveClass('mass-section-nav--hidden');
    expect(inline).not.toHaveAttribute('aria-hidden');
  });

  it('remembers display settings and text size across reloads', () => {
    const first = render(<MassOrderPage />);
    openSettings();
    fireEvent.click(screen.getByLabelText('Japanese'));
    fireEvent.click(screen.getByLabelText('Increase text size'));

    expect(JSON.parse(window.localStorage.getItem(DISPLAY_SETTINGS_KEY)!)).toEqual({
      showFurigana: true,
      showJp: true,
      showEnglish: true,
      lineByLine: false,
      sentenceBreaks: false,
    });
    expect(window.localStorage.getItem(FONT_SIZE_KEY)).toBe('18');

    first.unmount();
    const second = render(<MassOrderPage />);
    openSettings();
    expect(screen.getByLabelText('Japanese')).toBeChecked();
    expect(screen.getByText('18px')).toBeInTheDocument();
    second.container.querySelectorAll('.parallel-text').forEach((view) => {
      expect((view as HTMLElement).style.fontSize).toBe('18px');
    });
  });
});
