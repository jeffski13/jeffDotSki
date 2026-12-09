export type LyricsSong = {
  /** Romanized/English title. Also used as the `?title=` query parameter value. */
  titleEnglish: string;
  /** Original Japanese title. Omit for songs whose official title is English. */
  titleJapanese?: string;
  jp: string[];
  romaji: string[];
  furigana?: string[];
  /** Chord lines above lyric lines, in a monospaced layout. Shown by the "Guitar Tab" checkbox. */
  guitarTab?: string[];
  /**
   * The same tab with 漢字（かんじ）readings on the lyric lines. Chord lines are spaced for the
   * plain text, since the readings are drawn above the kanji and take no width.
   */
  guitarTabFurigana?: string[];
};

/** Title shown in the song dropdown, e.g. "いつか (Itsuka)" or "Departure". */
export function displayTitle(song: LyricsSong): string {
  return song.titleJapanese ? `${song.titleJapanese} (${song.titleEnglish})` : song.titleEnglish;
}
