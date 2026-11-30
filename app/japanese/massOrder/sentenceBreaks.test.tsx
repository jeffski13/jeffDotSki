/// <reference types="vitest/globals" />
import { render } from '@testing-library/react';
import { renderLines, splitEnglishSentences, splitJapaneseSentences } from './sentenceBreaks';

describe('splitJapaneseSentences', () => {
  it('breaks after each 。 and drops the space after it', () => {
    expect(splitJapaneseSentences('司：主（しゅ）は皆（みな）さんとともに。 アーメン。わたしたちは')).toEqual([
      '司：主（しゅ）は皆（みな）さんとともに。',
      'アーメン。',
      'わたしたちは',
    ]);
  });

  it('leaves text without 。 alone', () => {
    expect(splitJapaneseSentences('会：アーメン')).toEqual(['会：アーメン']);
    expect(splitJapaneseSentences('')).toEqual([]);
  });
});

describe('splitEnglishSentences', () => {
  it('breaks after a period followed by a space', () => {
    expect(splitEnglishSentences('P: Let us pray. Lord, hear us. A: Amen.')).toEqual([
      'P: Let us pray.',
      'Lord, hear us.',
      'A: Amen.',
    ]);
  });

  it('does not break after the "N." name placeholder', () => {
    expect(splitEnglishSentences('with N. our Pope and N. our Bishop. Amen.')).toEqual([
      'with N. our Pope and N. our Bishop.',
      'Amen.',
    ]);
  });

  it('does not break on periods without a following space', () => {
    expect(splitEnglishSentences('e.g. this')).toEqual(['e.g.', 'this']);
    expect(splitEnglishSentences('3.5 litres')).toEqual(['3.5 litres']);
  });
});

describe('renderLines', () => {
  it('separates lines with <br>', () => {
    const { container } = render(<p>{renderLines(['a', 'b', 'c'])}</p>);
    expect(container.querySelectorAll('br')).toHaveLength(2);
    expect(container.textContent).toBe('abc');
  });
});
