/// <reference types="vitest/globals" />
import { furiganaToKanji, furiganaToHiragana, hasFurigana, splitFurigana } from './furiganaText';

describe('furiganaToKanji', () => {
  it('drops the parenthesized reading but keeps the kanji', () => {
    expect(furiganaToKanji('今日（きょう）は良（よ）かったです。')).toBe('今日は良かったです。');
  });

  it('leaves non-furigana text untouched', () => {
    expect(furiganaToKanji('シーズン・オフの海（うみ）は笑（わら）い')).toBe('シーズン・オフの海は笑い');
  });

  it('keeps a literal space between adjacent kanji runs and their shared reading', () => {
    expect(furiganaToKanji('今（いま）頃 （ごろ）愛（あい）が痛（いた）いの')).toBe('今頃 愛が痛いの');
  });

  it('is a no-op on plain text with no furigana groups', () => {
    expect(furiganaToKanji('just text')).toBe('just text');
  });
});

describe('furiganaToHiragana', () => {
  it('replaces each kanji group with its reading', () => {
    expect(furiganaToHiragana('今日（きょう）は良（よ）かったです。')).toBe('きょうはよかったです。');
  });

  it('leaves text inside parentheses that do not follow kanji alone', () => {
    expect(furiganaToHiragana('（死者（ししゃ）のためのミサでは）')).toBe('（ししゃのためのミサでは）');
  });
});

describe('hasFurigana', () => {
  it('detects a kanji followed by its reading', () => {
    expect(hasFurigana('この道（みち） ずっと')).toBe(true);
    expect(hasFurigana('明日(あした)')).toBe(true);
  });

  it('ignores lines without furigana, including full-width parentheses after kana', () => {
    expect(hasFurigana('この道 ずっと')).toBe(false);
    expect(hasFurigana('カントリー・ロード（カントリー・ロード）')).toBe(false);
    expect(hasFurigana('')).toBe(false);
  });

  it('gives the same answer when called repeatedly', () => {
    expect(hasFurigana('道（みち）')).toBe(true);
    expect(hasFurigana('道（みち）')).toBe(true);
  });
});

describe('splitFurigana', () => {
  it('splits text and kanji-with-reading pieces in order', () => {
    expect(splitFurigana('あの街（まち）に気（き）がする')).toEqual([
      { text: 'あの' },
      { text: '街', reading: 'まち' },
      { text: 'に' },
      { text: '気', reading: 'き' },
      { text: 'がする' },
    ]);
  });

  it('keeps a space between the kanji and its reading as plain text after the kanji', () => {
    expect(splitFurigana('今（いま）頃 （ごろ）愛')).toEqual([
      { text: '今', reading: 'いま' },
      { text: '頃', reading: 'ごろ' },
      { text: ' 愛' },
    ]);
  });

  it('leaves kana in full-width parentheses as plain text', () => {
    expect(splitFurigana('いつもの僕（ぼく）さ（いつもの僕（ぼく）さ）')).toEqual([
      { text: 'いつもの' },
      { text: '僕', reading: 'ぼく' },
      { text: 'さ（いつもの' },
      { text: '僕', reading: 'ぼく' },
      { text: 'さ）' },
    ]);
  });

  it('returns a single text piece for a line without furigana', () => {
    expect(splitFurigana('カントリー・ロード')).toEqual([{ text: 'カントリー・ロード' }]);
    expect(splitFurigana('')).toEqual([]);
  });
});
