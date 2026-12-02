export type LyricsSong = {
  /** Romanized/English title. Also used as the `?title=` query parameter value. */
  titleEnglish: string;
  /** Original Japanese title. Omit for songs whose official title is English. */
  titleJapanese?: string;
  jp: string[];
  romaji: string[];
  furigana?: string[];
};

/** Title shown in the song dropdown, e.g. "いつか (Itsuka)" or "Departure". */
export function displayTitle(song: LyricsSong): string {
  return song.titleJapanese ? `${song.titleJapanese} (${song.titleEnglish})` : song.titleEnglish;
}
