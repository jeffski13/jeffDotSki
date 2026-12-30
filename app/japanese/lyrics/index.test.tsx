/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import HomePage from './index';
import {songs, songsByKey, MAX_FONT_SIZE} from './index';
import { displayTitle } from './src/types';

const renderPage = () => render(<MemoryRouter><HomePage /></MemoryRouter>);
const gear = () => screen.getByRole('button', { name: 'Display settings' });
// Renders the page with its display settings menu open.
const renderComponent = () => {
  const utils = renderPage();
  fireEvent.click(gear());
  return utils;
};
// The menu prefixes its checkbox ids; needed to tell the two "Furigana" options apart.
const settingById = (id: string) => document.querySelector(`[id$="-${id}"]`);

describe('PracticeNihongoLyrics', () => {
  it('renders all song titles in the dropdown', () => {
    renderComponent();
    const select = screen.getByRole('combobox');
    const options = Array.from((select as HTMLSelectElement).options).map((o) => o.value);
    expect(options).toEqual(songs.map((s) => s.titleEnglish));
  });

  it('keeps the display settings and text size behind the gear, with the song dropdown always shown', () => {
    renderPage();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.queryByLabelText('Japanese')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Increase text size')).not.toBeInTheDocument();

    fireEvent.click(gear());
    const panel = screen.getByRole('group', { name: 'Display settings' });
    expect(panel).toContainElement(screen.getByLabelText('Japanese'));
    expect(panel).toContainElement(screen.getByLabelText('Line by line'));
    expect(panel).toContainElement(screen.getByLabelText('Increase text size'));
    expect(panel).not.toContainElement(screen.getByRole('combobox'));
  });

  it('labels dropdown options with the Japanese and English titles', () => {
    renderComponent();
    const labels = Array.from((screen.getByRole('combobox') as HTMLSelectElement).options).map((o) => o.textContent);
    expect(labels).toEqual(songs.map(displayTitle));
    expect(labels).toContain('いつか (Itsuka)');
    expect(labels).toContain('Departure');
  });

  it('has a unique titleEnglish for every song', () => {
    const titles = songs.map((s) => s.titleEnglish.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
  });

  describe('displayTitle', () => {
    it('shows the Japanese title followed by the English title', () => {
      expect(displayTitle({ titleEnglish: 'Reason', titleJapanese: '理由', jp: [], romaji: [] })).toBe('理由 (Reason)');
    });

    it('shows only the English title when there is no Japanese title', () => {
      expect(displayTitle({ titleEnglish: 'Land', jp: [], romaji: [] })).toBe('Land');
    });
  });

  it.each(songs)('renders the correct number of lyric lines for $titleEnglish', (song) => {
    const { container } = renderComponent();
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: song.titleEnglish } });

    const expectedRows = Math.max(song.jp.length, song.romaji.length);
    // Default display settings show only the Furigana column, skipped if the song has no furigana lines.
    const expectedColumns = Number(!!song.furigana?.length);
    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(expectedColumns);
    container.querySelectorAll('.parallel-text-column').forEach((col) => {
      expect(col.querySelectorAll('.parallel-text-line')).toHaveLength(expectedRows);
    });
  });

  describe('display mode checkboxes', () => {
    const song = songsByKey.bayCity;
    const jpLine = song.jp[0];
    const romajiLine = song.romaji[0];
    const SETTINGS_KEY = 'practiceNihongoLyrics.displaySettings.v2';

    const selectSong = (title: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value: title } });
    const jpFurigana = () => settingById('jp-furigana') as HTMLInputElement | null;

    beforeEach(() => {
      window.localStorage.clear();
    });

    it('defaults to Japanese with furigana, Romaji unchecked', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);

      expect(screen.getByLabelText('Japanese')).toBeChecked();
      expect(jpFurigana()).toBeChecked();
      expect(screen.getByLabelText('Romaji')).not.toBeChecked();

      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(1);
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
      expect(container.textContent).not.toContain(romajiLine);
    });

    it('shows plain Japanese, without readings, when its Furigana option is unchecked', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);

      fireEvent.click(jpFurigana()!);

      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(1);
      expect(container.querySelectorAll('ruby')).toHaveLength(0);
      expect(container.textContent).toContain(jpLine);
    });

    it('shows the Furigana option only while Japanese is checked', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);

      fireEvent.click(screen.getByLabelText('Japanese'));
      expect(jpFurigana()).toBeNull();
      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);

      fireEvent.click(screen.getByLabelText('Japanese'));
      expect(jpFurigana()).toBeChecked();
    });

    it('shows Japanese and Romaji side by side when both are checked', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);

      fireEvent.click(screen.getByLabelText('Romaji'));

      const columns = container.querySelectorAll('.parallel-text-column');
      expect(columns).toHaveLength(2);
      expect(columns[0].querySelectorAll('ruby').length).toBeGreaterThan(0);
      expect(columns[1].textContent).toContain(romajiLine);
    });

    it('keeps Line by line in its own group, apart from the display options', () => {
      renderComponent();
      const layoutGroup = screen.getByLabelText('Line by line').closest('.display-settings-layout');
      expect(layoutGroup).not.toBeNull();
      expect(layoutGroup).not.toContainElement(screen.getByLabelText('Japanese'));
    });

    it('persists display settings to localStorage and restores them on reload', () => {
      const first = renderComponent();
      selectSong(song.titleEnglish);

      fireEvent.click(jpFurigana()!);
      fireEvent.click(screen.getByLabelText('Romaji'));

      const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY)!);
      expect(saved).toEqual({
        showJp: true,
        jpFurigana: false,
        showRomaji: true,
        showGuitarTab: false,
        tabFurigana: true,
        lineByLine: false,
      });

      first.unmount();

      const second = renderComponent();
      expect(screen.getByLabelText('Japanese')).toBeChecked();
      expect(jpFurigana()).not.toBeChecked();
      expect(screen.getByLabelText('Romaji')).toBeChecked();
      expect(second.container.textContent).toContain(jpLine);
      expect(second.container.textContent).toContain(romajiLine);
    });

    it('ignores settings saved by the old checkbox layout', () => {
      window.localStorage.setItem('practiceNihongoLyrics.displaySettings', JSON.stringify({ showJp: false, showFurigana: true }));
      renderComponent();
      expect(screen.getByLabelText('Japanese')).toBeChecked();
    });
  });

  describe('disabling checkboxes for empty lyric arrays', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it.each(songs)('disables checkboxes whose arrays are empty for $titleEnglish', (song) => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      const hasJapanese = song.jp.length > 0 || !!song.furigana?.length;
      expect((screen.getByLabelText('Japanese') as HTMLInputElement).disabled).toBe(!hasJapanese);
      expect((screen.getByLabelText('Romaji') as HTMLInputElement).disabled).toBe(song.romaji.length === 0);
      if (hasJapanese) {
        expect((settingById('jp-furigana') as HTMLInputElement).disabled).toBe(!song.furigana?.length);
      }
    });

    it('disables Romaji for a song with no romaji lines', () => {
      const song = songsByKey.aitai;
      expect(song.romaji).toHaveLength(0);

      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect(screen.getByLabelText('Romaji')).toBeDisabled();
      expect(screen.getByLabelText('Japanese')).toBeEnabled();
      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(1);
    });

    it('enables Romaji again when switching to a song that has romaji lines', () => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.aitai.titleEnglish } });
      expect(screen.getByLabelText('Romaji')).toBeDisabled();

      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.bayCity.titleEnglish } });
      expect(screen.getByLabelText('Romaji')).toBeEnabled();
      expect(screen.getByLabelText('Romaji')).not.toBeChecked();
    });
  });

  describe('guitar tab', () => {
    const song = songsByKey.countryroad;
    const selectSong = (title: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value: title } });
    const tabFurigana = () => settingById('tab-furigana') as HTMLInputElement | null;

    beforeEach(() => {
      window.localStorage.clear();
    });

    it.each(songs)('shows the Guitar Tab checkbox only when $titleEnglish has a guitar tab', (s) => {
      renderComponent();
      selectSong(s.titleEnglish);

      const checkbox = screen.queryByLabelText('Guitar Tab');
      if (s.guitarTab?.length || s.guitarTabFurigana?.length) {
        expect(checkbox).toBeInTheDocument();
      } else {
        expect(checkbox).not.toBeInTheDocument();
      }
    });

    it('is unchecked by default, with its Furigana option shown once checked', () => {
      renderComponent();
      selectSong(song.titleEnglish);

      expect(screen.getByLabelText('Guitar Tab')).not.toBeChecked();
      expect(tabFurigana()).toBeNull();

      fireEvent.click(screen.getByLabelText('Guitar Tab'));
      expect(tabFurigana()).toBeChecked();
      expect(JSON.parse(window.localStorage.getItem('practiceNihongoLyrics.displaySettings.v2')!).showGuitarTab).toBe(true);
    });

    it('hides the checkbox when switching to a song without a guitar tab', () => {
      renderComponent();
      selectSong(song.titleEnglish);
      expect(screen.getByLabelText('Guitar Tab')).toBeInTheDocument();

      selectSong(songsByKey.bayCity.titleEnglish);
      expect(screen.queryByLabelText('Guitar Tab')).not.toBeInTheDocument();
    });

    it('shows the whole tab as its own column beside Japanese and Romaji', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);

      fireEvent.click(screen.getByLabelText('Guitar Tab'));
      let columns = container.querySelectorAll('.parallel-text-column');
      expect(columns).toHaveLength(2);
      expect(columns[1].querySelectorAll('.guitar-tab-line')).toHaveLength(song.guitarTabFurigana!.length);
      expect(columns[1].querySelectorAll('.guitar-tab-chords').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByLabelText('Japanese'));
      columns = container.querySelectorAll('.parallel-text-column');
      expect(columns).toHaveLength(1);
      expect(columns[0].querySelector('.guitar-tab')).not.toBeNull();
    });

    it('uses the tab with readings while its Furigana option is checked, and the plain tab otherwise', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);
      fireEvent.click(screen.getByLabelText('Japanese'));
      fireEvent.click(screen.getByLabelText('Guitar Tab'));

      expect(container.querySelectorAll('.guitar-tab-ruby').length).toBeGreaterThan(0);

      fireEvent.click(tabFurigana()!);
      expect(container.querySelectorAll('.guitar-tab-line')).toHaveLength(song.guitarTab!.length);
      expect(container.querySelectorAll('.guitar-tab-ruby')).toHaveLength(0);
    });

    it('keeps its Furigana option separate from the Japanese one', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);
      fireEvent.click(screen.getByLabelText('Guitar Tab'));

      fireEvent.click(settingById('jp-furigana')!);
      expect(tabFurigana()).toBeChecked();
      expect(container.querySelectorAll('ruby')).toHaveLength(0);
      expect(container.querySelectorAll('.guitar-tab-ruby').length).toBeGreaterThan(0);
    });

    it('shows lyrics for a song without a tab even when the saved setting is checked', () => {
      const { container } = renderComponent();
      selectSong(song.titleEnglish);
      fireEvent.click(screen.getByLabelText('Guitar Tab'));

      selectSong(songsByKey.bayCity.titleEnglish);
      expect(container.querySelector('.guitar-tab')).toBeNull();
      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(1);
    });
  });

  describe('line by line mode', () => {
    const song = songsByKey.bayCity;
    const jpLine = song.jp[0];
    const romajiLine = song.romaji[0];

    beforeEach(() => {
      window.localStorage.clear();
    });

    it('defaults to unchecked, showing the display options in columns', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect(screen.getByLabelText('Line by line')).not.toBeChecked();
      expect(container.querySelectorAll('.parallel-text-column').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('.parallel-text-group')).toHaveLength(0);
    });

    it('interleaves Japanese and romaji per line when checked', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(settingById('jp-furigana')!);
      fireEvent.click(screen.getByLabelText('Romaji'));
      fireEvent.click(screen.getByLabelText('Line by line'));

      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);
      const firstGroupLines = container.querySelectorAll('.parallel-text-group')[0].querySelectorAll('.parallel-text-line');
      expect(firstGroupLines).toHaveLength(2);
      expect(firstGroupLines[0].textContent).toBe(jpLine);
      expect(firstGroupLines[1].textContent).toBe(romajiLine);
    });

    it('shows each line\'s chords and tab lyric with the Japanese line', () => {
      const tabSong = songsByKey.countryroad;
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: tabSong.titleEnglish } });
      fireEvent.click(screen.getByLabelText('Guitar Tab'));
      fireEvent.click(settingById('tab-furigana')!);
      fireEvent.click(screen.getByLabelText('Line by line'));

      const groups = container.querySelectorAll('.parallel-text-group');
      expect(groups).toHaveLength(tabSong.jp.length);

      // The first line: the intro and chorus heading, then the chord line above the lyric.
      const firstTab = groups[0].querySelector('.guitar-tab--inline')!;
      const firstGroupLines = groups[0].querySelectorAll(':scope > .parallel-text-line');
      expect(firstGroupLines).toHaveLength(2);
      expect(firstGroupLines[0].textContent).toBe(tabSong.jp[0]);
      const tabLines = Array.from(firstTab.querySelectorAll('.guitar-tab-line')).map((l) => l.textContent);
      expect(tabLines).toEqual(['[Intro]', 'G  G/D  x4', '[Chorus]', '            G', 'カントリー・ロード']);

      // Separator lines show the separator only, with no tab.
      const separatorIdx = tabSong.jp.findIndex((l) => l.startsWith('---'));
      expect(groups[separatorIdx].querySelector('.guitar-tab')).toBeNull();

      // Every lyric line of the tab appears exactly once.
      const shownLyrics = Array.from(container.querySelectorAll('.guitar-tab-line'))
        .map((l) => l.textContent!)
        .filter((l) => /[ぁ-んァ-ン一-鿿]/.test(l) && !l.startsWith('['));
      expect(shownLyrics).toHaveLength(tabSong.guitarTab!.filter((l) => /[ぁ-んァ-ン一-鿿]/.test(l)).length);
    });
  });

  describe('text size controls', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it('defaults to 30px', () => {
      renderComponent();
      expect(screen.getByText('30px')).toBeInTheDocument();
    });

    it('increases and decreases the font size, disabling buttons at the limits', () => {
      renderComponent();
      const decrease = screen.getByLabelText('Decrease text size');
      const increase = screen.getByLabelText('Increase text size');

      fireEvent.click(increase);
      expect(screen.getByText('32px')).toBeInTheDocument();

      fireEvent.click(decrease);
      fireEvent.click(decrease);
      expect(screen.getByText('28px')).toBeInTheDocument();

      for (let i = 0; i < 10; i++) fireEvent.click(decrease);
      expect(screen.getByText('12px')).toBeInTheDocument();
      expect(decrease).toBeDisabled();

      for (let i = 0; i < 20; i++) fireEvent.click(increase);
      expect(screen.getByText(`${MAX_FONT_SIZE}px`)).toBeInTheDocument();
      expect(increase).toBeDisabled();
    });

    it('applies the font size to the lyrics area', () => {
      const { container } = renderComponent();
      fireEvent.click(screen.getByLabelText('Increase text size'));

      const area = container.querySelector('.parallel-text') as HTMLElement;
      expect(area.style.fontSize).toBe('32px');
    });

    it('persists the font size to localStorage and restores it on reload', () => {
      const first = renderComponent();
      fireEvent.click(screen.getByLabelText('Increase text size'));

      expect(window.localStorage.getItem('practiceNihongoLyrics.fontSize')).toBe('32');

      first.unmount();

      renderComponent();
      expect(screen.getByText('32px')).toBeInTheDocument();
    });
  });

  describe('title query parameter', () => {
    const SELECTED_SONG_KEY = 'practiceNihongoLyrics.selectedSongIndex';
    let currentSearch = '';
    const LocationSpy = () => {
      currentSearch = useLocation().search;
      return null;
    };
    const renderAt = (url: string) =>
      render(
        <MemoryRouter initialEntries={[url]}>
          <HomePage />
          <LocationSpy />
        </MemoryRouter>
      );
    const selectedValue = () => (screen.getByRole('combobox') as HTMLSelectElement).value;

    beforeEach(() => {
      window.localStorage.clear();
      currentSearch = '';
    });

    it.each(songs)('selects $titleEnglish from ?title=', (song) => {
      renderAt(`/?title=${encodeURIComponent(song.titleEnglish)}`);
      expect(selectedValue()).toBe(song.titleEnglish);
    });

    it('matches the title case-insensitively', () => {
      renderAt('/?title=stay%20with%20me');
      expect(selectedValue()).toBe(songsByKey.stayWithMe.titleEnglish);
    });

    it('overrides and overwrites the song saved in localStorage', () => {
      window.localStorage.setItem(SELECTED_SONG_KEY, String(songs.indexOf(songsByKey.tegami)));
      renderAt('/?title=Reason');

      expect(selectedValue()).toBe(songsByKey.reason.titleEnglish);
      expect(window.localStorage.getItem(SELECTED_SONG_KEY)).toBe(String(songs.indexOf(songsByKey.reason)));
    });

    it('falls back to the localStorage song when the query parameter is missing', () => {
      window.localStorage.setItem(SELECTED_SONG_KEY, String(songs.indexOf(songsByKey.tegami)));
      renderAt('/');
      expect(selectedValue()).toBe(songsByKey.tegami.titleEnglish);
    });

    it('ignores an unknown title and falls back to the localStorage song', () => {
      window.localStorage.setItem(SELECTED_SONG_KEY, String(songs.indexOf(songsByKey.tegami)));
      renderAt('/?title=notASong');
      expect(selectedValue()).toBe(songsByKey.tegami.titleEnglish);
      expect(window.localStorage.getItem(SELECTED_SONG_KEY)).toBe(String(songs.indexOf(songsByKey.tegami)));
    });

    it('updates the query parameter when a song is chosen from the dropdown', () => {
      renderAt('/?title=Reason');
      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.land.titleEnglish } });

      expect(new URLSearchParams(currentSearch).get('title')).toBe('Land');
      expect(window.localStorage.getItem(SELECTED_SONG_KEY)).toBe(String(songs.indexOf(songsByKey.land)));
    });
  });
});
