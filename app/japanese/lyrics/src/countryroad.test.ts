/// <reference types="vitest/globals" />
import countryroad from './countryroad';
import { furiganaToKanji } from '../../shared/furiganaText';

describe('カントリー・ロード guitar tabs', () => {
  it('has a furigana tab that is the plain tab plus readings, line for line', () => {
    expect(countryroad.guitarTabFurigana!.map(furiganaToKanji)).toEqual(countryroad.guitarTab);
  });

  it('gives every kanji in the furigana tab a reading', () => {
    for (const line of countryroad.guitarTabFurigana!) {
      expect(line.replace(/[一-鿿㐀-䶿々]+（[^）]+）/g, '')).not.toMatch(/[一-鿿㐀-䶿々]/);
    }
  });
});
