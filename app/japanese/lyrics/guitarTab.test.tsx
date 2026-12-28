/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render } from '@testing-library/react';
import { GuitarTab, isChordLine, isSectionLine, isTabLyricLine, tabChunksForRows } from './guitarTab';

describe('isChordLine', () => {
  it.each(['G', '            G', 'D      Em     C', 'Em    D/F#      G', 'D     D7', 'G  G/D  x4', 'Cmaj7 Asus4 Bb'])(
    'treats %j as a chord line',
    (line) => expect(isChordLine(line)).toBe(true)
  );

  it.each(['', '   ', 'カントリー・ロード', '[Chorus]', '-----------------------------', 'x4', 'Go home'])(
    'does not treat %j as a chord line',
    (line) => expect(isChordLine(line)).toBe(false)
  );
});

describe('isSectionLine', () => {
  it('recognises bracketed headings only', () => {
    expect(isSectionLine('[Verse 1]')).toBe(true);
    expect(isSectionLine('G')).toBe(false);
    expect(isSectionLine('カントリー・ロード')).toBe(false);
  });
});

describe('GuitarTab', () => {
  it('renders every line in order, preserving leading spaces, with chord and section classes', () => {
    const lines = ['[Chorus]', '            G', 'カントリー・ロード', ''];
    const { container } = render(<GuitarTab lines={lines} fontSize={24} />);

    const rendered = container.querySelectorAll('.guitar-tab-line');
    expect(rendered).toHaveLength(4);
    expect(rendered[0]).toHaveClass('guitar-tab-section');
    expect(rendered[1]).toHaveClass('guitar-tab-chords');
    expect(rendered[1].textContent).toBe('            G');
    expect(rendered[2]).not.toHaveClass('guitar-tab-chords');
    expect(rendered[2].textContent).toBe('カントリー・ロード');
    expect(rendered[3].textContent).toBe(' ');
    expect((container.querySelector('.guitar-tab') as HTMLElement).style.fontSize).toBe('24px');
  });

  it('shows readings above the kanji on lines with furigana, keeping the plain text', () => {
    const lines = ['D      Em     C', 'この道（みち） ずっと ゆけば'];
    const { container } = render(<GuitarTab lines={lines} fontSize={24} />);

    const lyric = container.querySelectorAll('.guitar-tab-line')[1];
    expect(lyric).toHaveClass('guitar-tab-furigana');
    const ruby = lyric.querySelectorAll('.guitar-tab-ruby');
    expect(ruby).toHaveLength(1);
    expect(ruby[0].firstChild!.textContent).toBe('道');
    expect(ruby[0].querySelector('.guitar-tab-rt')!.textContent).toBe('みち');
    // Without the readings, the line reads as the plain lyric the chords are spaced for.
    const clone = lyric.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.guitar-tab-rt').forEach((rt) => rt.remove());
    expect(clone.textContent).toBe('この道 ずっと ゆけば');
    expect(lyric.textContent).not.toContain('（');
  });

  it('shows full-width parentheses that are not furigana as written', () => {
    const { container } = render(<GuitarTab lines={['カントリー・ロード（カントリー・ロード）']} fontSize={24} />);
    const line = container.querySelector('.guitar-tab-line')!;
    expect(line).not.toHaveClass('guitar-tab-furigana');
    expect(line.querySelector('.guitar-tab-ruby')).toBeNull();
    expect(line.textContent).toBe('カントリー・ロード（カントリー・ロード）');
  });
});

describe('isTabLyricLine', () => {
  it('accepts sung lines only', () => {
    expect(isTabLyricLine('カントリー・ロード')).toBe(true);
    expect(isTabLyricLine('この道（みち） ずっと')).toBe(true);
    expect(isTabLyricLine('D      Em')).toBe(false);
    expect(isTabLyricLine('[Chorus]')).toBe(false);
    expect(isTabLyricLine('-----')).toBe(false);
    expect(isTabLyricLine('  ')).toBe(false);
  });
});

describe('tabChunksForRows', () => {
  const tab = ['[Intro]', 'G', '-----', '[Chorus]', 'G', 'いち', 'D', 'に', '-----', '[Verse]', 'C', 'さん', 'G'];

  it('pairs each tab lyric, with the chords and headings above it, with the next lyric row', () => {
    expect(tabChunksForRows(tab, [true, true, false, true])).toEqual([
      ['[Intro]', 'G', '[Chorus]', 'G', 'いち'],
      ['D', 'に'],
      null,
      ['[Verse]', 'C', 'さん', 'G'],
    ]);
  });

  it('adds extra tab lyrics to the last lyric row', () => {
    expect(tabChunksForRows(tab, [true, false, true])).toEqual([
      ['[Intro]', 'G', '[Chorus]', 'G', 'いち'],
      null,
      ['D', 'に', '[Verse]', 'C', 'さん', 'G'],
    ]);
  });

  it('leaves rows beyond the tab\'s lyrics empty', () => {
    expect(tabChunksForRows(['C', 'いち'], [true, true])).toEqual([['C', 'いち'], null]);
  });

  it('returns no chunks when there are no lyric rows', () => {
    expect(tabChunksForRows(tab, [false, false])).toEqual([null, null]);
    expect(tabChunksForRows(tab, [])).toEqual([]);
  });
});

describe('GuitarTab inline', () => {
  it('renders with spans so it can sit inside a paragraph', () => {
    const { container } = render(<p><GuitarTab lines={['G', 'いち']} inline /></p>);
    const tab = container.querySelector('.guitar-tab')!;
    expect(tab.tagName).toBe('SPAN');
    expect(tab).toHaveClass('guitar-tab--inline');
    expect(tab.querySelectorAll('span.guitar-tab-line')).toHaveLength(2);
    expect(tab.getAttribute('style')).toBeNull();
  });
});
