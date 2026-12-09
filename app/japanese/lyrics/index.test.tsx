/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import HomePage from './index';
import {songs, songsByKey, MAX_FONT_SIZE} from './index';
import { displayTitle } from './src/types';

const renderComponent = () => render(<MemoryRouter><HomePage /></MemoryRouter>);

describe('PracticeNihongoLyrics', () => {
  it('renders all song titles in the dropdown', () => {
    renderComponent();
    const select = screen.getByRole('combobox');
    const options = Array.from((select as HTMLSelectElement).options).map((o) => o.value);
    expect(options).toEqual(songs.map((s) => s.titleEnglish));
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
    const song = songs.find((s) => s.titleEnglish === 'Bay City')!;
    const jpLine = song.jp[0];
    const romajiLine = song.romaji[0];

    beforeEach(() => {
      window.localStorage.clear();
    });

    it('defaults to only Furigana checked, with Japanese and Romaji unchecked', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect(screen.getByLabelText('Japanese')).not.toBeChecked();
      expect(screen.getByLabelText('Furigana')).toBeChecked();
      expect(screen.getByLabelText('Romaji')).not.toBeChecked();

      expect(container.textContent).not.toContain(jpLine);
      expect(container.textContent).not.toContain(romajiLine);
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
    });

    it('shows the Japanese column once its checkbox is checked', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(screen.getByLabelText('Japanese'));

      expect(container.textContent).toContain(jpLine);
      expect(container.textContent).not.toContain(romajiLine);
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
    });

    it('shows the Romaji column once its checkbox is checked, leaving the others', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(screen.getByLabelText('Japanese'));
      fireEvent.click(screen.getByLabelText('Romaji'));

      expect(container.textContent).toContain(jpLine);
      expect(container.textContent).toContain(romajiLine);
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
    });

    it('hides the Furigana column when its checkbox is unchecked, leaving the others', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(screen.getByLabelText('Japanese'));
      fireEvent.click(screen.getByLabelText('Furigana'));

      expect(container.textContent).toContain(jpLine);
      expect(container.textContent).not.toContain(romajiLine);
      expect(container.querySelectorAll('ruby')).toHaveLength(0);
    });

    it('re-hides a column when its checkbox is unchecked again', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });
      const jpCheckbox = screen.getByLabelText('Japanese');

      fireEvent.click(jpCheckbox);
      expect(container.textContent).toContain(jpLine);

      fireEvent.click(jpCheckbox);
      expect(container.textContent).not.toContain(jpLine);
    });

    it('persists display settings to localStorage and restores them on reload', () => {
      const first = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(screen.getByLabelText('Japanese'));
      fireEvent.click(screen.getByLabelText('Romaji'));

      const saved = JSON.parse(window.localStorage.getItem('practiceNihongoLyrics.displaySettings')!);
      expect(saved).toEqual({ showJp: true, showFurigana: true, showRomaji: true, showGuitarTab: false, lineByLine: false });

      first.unmount();

      const second = renderComponent();
      expect(screen.getByLabelText('Japanese')).toBeChecked();
      expect(screen.getByLabelText('Furigana')).toBeChecked();
      expect(screen.getByLabelText('Romaji')).toBeChecked();
      expect(second.container.textContent).toContain(jpLine);
      expect(second.container.textContent).toContain(romajiLine);
    });
  });

  describe('disabling checkboxes for empty lyric arrays', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it.each(songs)('disables checkboxes whose arrays are empty for $titleEnglish', (song) => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect((screen.getByLabelText('Japanese') as HTMLInputElement).disabled).toBe(song.jp.length === 0);
      expect((screen.getByLabelText('Romaji') as HTMLInputElement).disabled).toBe(song.romaji.length === 0);
      expect((screen.getByLabelText('Furigana') as HTMLInputElement).disabled).toBe(!song.furigana?.length);
    });

    it('disables Romaji and hides its column for a song with no romaji lines', () => {
      const song = songsByKey.aitai;
      expect(song.romaji).toHaveLength(0);

      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect(screen.getByLabelText('Romaji')).toBeDisabled();
      expect(screen.getByLabelText('Japanese')).toBeEnabled();
      // Only the Furigana column remains.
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

  describe('guitar tab checkbox', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it.each(songs)('shows the Guitar Tab checkbox only when $titleEnglish has a guitar tab', (song) => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      const checkbox = screen.queryByLabelText('Guitar Tab');
      if (song.guitarTab?.length) {
        expect(checkbox).toBeInTheDocument();
      } else {
        expect(checkbox).not.toBeInTheDocument();
      }
    });

    it('shows the checkbox for Country Road, unchecked by default, and persists checking it', () => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.countryroad.titleEnglish } });

      const checkbox = screen.getByLabelText('Guitar Tab');
      expect(checkbox).not.toBeChecked();

      fireEvent.click(checkbox);
      expect(checkbox).toBeChecked();
      expect(JSON.parse(window.localStorage.getItem('practiceNihongoLyrics.displaySettings')!).showGuitarTab).toBe(true);
    });

    it('hides the checkbox when switching to a song without a guitar tab', () => {
      renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.countryroad.titleEnglish } });
      expect(screen.getByLabelText('Guitar Tab')).toBeInTheDocument();

      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.bayCity.titleEnglish } });
      expect(screen.queryByLabelText('Guitar Tab')).not.toBeInTheDocument();
    });
  });

  describe('showing the guitar tab', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it('replaces the lyric columns with the tab while checked, and restores them when unchecked', () => {
      const song = songsByKey.countryroad;
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });
      expect(container.querySelector('.guitar-tab')).toBeNull();

      fireEvent.click(screen.getByLabelText('Guitar Tab'));
      const tabLines = container.querySelectorAll('.guitar-tab-line');
      expect(tabLines).toHaveLength(song.guitarTab!.length);
      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);
      expect(container.querySelectorAll('.guitar-tab-chords').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByLabelText('Guitar Tab'));
      expect(container.querySelector('.guitar-tab')).toBeNull();
      expect(container.querySelectorAll('.parallel-text-column').length).toBeGreaterThan(0);
    });

    it('uses the furigana tab while Furigana is checked and the plain tab otherwise', () => {
      const song = songsByKey.countryroad;
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });
      fireEvent.click(screen.getByLabelText('Guitar Tab'));

      expect(screen.getByLabelText('Furigana')).toBeChecked();
      expect(container.querySelectorAll('.guitar-tab-line')).toHaveLength(song.guitarTabFurigana!.length);
      expect(container.querySelectorAll('.guitar-tab-ruby').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByLabelText('Furigana'));
      expect(container.querySelectorAll('.guitar-tab-line')).toHaveLength(song.guitarTab!.length);
      expect(container.querySelectorAll('.guitar-tab-ruby')).toHaveLength(0);
    });

    it('shows lyrics for a song without a tab even when the saved setting is checked', () => {
      const first = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.countryroad.titleEnglish } });
      fireEvent.click(screen.getByLabelText('Guitar Tab'));

      fireEvent.change(screen.getByRole('combobox'), { target: { value: songsByKey.bayCity.titleEnglish } });
      expect(first.container.querySelector('.guitar-tab')).toBeNull();
      expect(first.container.querySelectorAll('.parallel-text-column').length).toBeGreaterThan(0);
    });
  });

  describe('line by line mode', () => {
    const song = songs.find((s) => s.titleEnglish === 'Bay City')!;
    const jpLine = song.jp[0];
    const romajiLine = song.romaji[0];

    beforeEach(() => {
      window.localStorage.clear();
    });

    it('defaults to unchecked, showing language options grouped into columns', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      expect(screen.getByLabelText('Line by line')).not.toBeChecked();
      expect(container.querySelectorAll('.parallel-text-column').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('.parallel-text-group')).toHaveLength(0);
    });

    it('interleaves furigana, kanji, and romaji per line when checked', () => {
      const { container } = renderComponent();
      fireEvent.change(screen.getByRole('combobox'), { target: { value: song.titleEnglish } });

      fireEvent.click(screen.getByLabelText('Japanese'));
      fireEvent.click(screen.getByLabelText('Romaji'));
      fireEvent.click(screen.getByLabelText('Line by line'));

      expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);
      const groups = container.querySelectorAll('.parallel-text-group');
      expect(groups.length).toBeGreaterThan(0);

      const firstGroupLines = groups[0].querySelectorAll('.parallel-text-line');
      expect(firstGroupLines).toHaveLength(3);
      expect(firstGroupLines[0].querySelector('ruby')).not.toBeNull();
      expect(firstGroupLines[1].textContent).toBe(jpLine);
      expect(firstGroupLines[2].textContent).toBe(romajiLine);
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
