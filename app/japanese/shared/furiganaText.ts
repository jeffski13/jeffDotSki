// Matches the same 漢字（かんじ）groups as furiganaRuby's rendering regex, but collapses each
// one down to just its reading, dropping the kanji and parentheses so a furigana-annotated
// line reduces to its plain hiragana reading.
const KANJI_FURIGANA_GROUP_REGEX = /[一-鿿㐀-䶿々]+ *[(（]([^)）]+)[)）]/g;

export function furiganaToHiragana(furiganaLine: string): string {
  return furiganaLine.replace(KANJI_FURIGANA_GROUP_REGEX, '$1');
}

// Same match as KANJI_FURIGANA_GROUP_REGEX, but captures the kanji (plus any trailing space
// before the parentheses, see buildFurigana) instead of the reading, so a hand-edited furigana
// line can be reduced back down to its plain kanji form for FuriganaLine.kanji.
const KANJI_FURIGANA_KANJI_GROUP_REGEX = /([一-鿿㐀-䶿々]+ *)[(（][^)）]+[)）]/g;

export function furiganaToKanji(furiganaLine: string): string {
  return furiganaLine.replace(KANJI_FURIGANA_KANJI_GROUP_REGEX, '$1');
}

export type FuriganaSegment = { text: string; reading?: string };

// Same 漢字（かんじ）groups as above. A space between the kanji and its parentheses stays
// as plain text after the kanji, so the line's visible width is unchanged.
const KANJI_FURIGANA_SPLIT_REGEX = /([一-鿿㐀-䶿々]+)( *)[(（]([^)）]+)[)）]/g;

/** True when the line has at least one 漢字（かんじ）furigana group. */
export function hasFurigana(line: string): boolean {
  return new RegExp(KANJI_FURIGANA_SPLIT_REGEX.source).test(line);
}

/** Splits a line into plain text and kanji-with-reading pieces, in order. */
export function splitFurigana(line: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  const pushText = (text: string) => {
    if (!text) return;
    const last = segments[segments.length - 1];
    if (last && last.reading === undefined) last.text += text;
    else segments.push({ text });
  };
  let lastIndex = 0;
  for (const match of line.matchAll(KANJI_FURIGANA_SPLIT_REGEX)) {
    pushText(line.slice(lastIndex, match.index));
    segments.push({ text: match[1], reading: match[3] });
    pushText(match[2]);
    lastIndex = match.index! + match[0].length;
  }
  pushText(line.slice(lastIndex));
  return segments;
}
