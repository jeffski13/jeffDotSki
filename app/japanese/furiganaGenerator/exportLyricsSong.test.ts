/// <reference types="vitest/globals" />
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { buildLyricsSongFileContent, toCamelCaseFileName } from './exportLyricsSong';
import type { FuriganaLine } from './furiganaGenerator';

const lyricsTypesPath = path.resolve(__dirname, '../lyrics/src/types.ts');

function propertyName(name: ts.PropertyName): string {
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : name.getText();
}

// Reads the LyricsSong property names straight from types.ts at test time. Types are erased at
// runtime and vitest doesn't typecheck, so this is what keeps the test from going stale when
// LyricsSong gains, loses, or renames a property.
function lyricsSongPropertyNames(): string[] {
  const source = ts.createSourceFile(lyricsTypesPath, readFileSync(lyricsTypesPath, 'utf8'), ts.ScriptTarget.Latest, true);
  const alias = source.statements.find(
    (s): s is ts.TypeAliasDeclaration => ts.isTypeAliasDeclaration(s) && s.name.text === 'LyricsSong',
  );
  if (!alias || !ts.isTypeLiteralNode(alias.type)) {
    throw new Error('Could not find `type LyricsSong = { ... }` in lyrics/src/types.ts');
  }
  return alias.type.members.filter(ts.isPropertySignature).map((m) => propertyName(m.name));
}

// Parses the generated file and returns the property names of the `const lyrics: LyricsSong = {...}` object.
function exportedObjectPropertyNames(content: string): string[] {
  const source = ts.createSourceFile('exported.ts', content, ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const decl of statement.declarationList.declarations) {
      if (decl.initializer && ts.isObjectLiteralExpression(decl.initializer)) {
        return decl.initializer.properties.map((p) => (p.name ? propertyName(p.name) : p.getText()));
      }
    }
  }
  throw new Error('Could not find an object literal in the exported file content');
}

const convertedLines: FuriganaLine[] = [
  { kanji: '誰にも見せない', hiragana: 'だれにもみせない', furigana: '誰（だれ）にも見（み）せない' },
  { kanji: '泪があった', hiragana: 'なみだがあった', furigana: '泪（なみだ）があった' },
];

describe('buildLyricsSongFileContent', () => {
  it('exports an empty titleJapanese when no Japanese title is given', () => {
    const content = buildLyricsSongFileContent({
      titleEnglish: 'Departure',
      titleJapanese: '',
      kanjiText: '誰にも見せない\n泪があった',
      romajiText: '',
      convertedLines,
    });

    expect(content).toContain('  titleEnglish: "Departure",\n  titleJapanese: "",\n');
  });

  it('builds a LyricsSong module with an empty romaji array when romajiText is blank', () => {
    const content = buildLyricsSongFileContent({
      titleEnglish: 'Namida',
      titleJapanese: '涙',
      kanjiText: '誰にも見せない\n泪があった',
      romajiText: '',
      convertedLines,
    });

    expect(content).toBe(
      `import type { LyricsSong } from "./types";

const lyrics: LyricsSong = {
  titleEnglish: "Namida",
  titleJapanese: "涙",
  jp: [
    "誰にも見せない",
    "泪があった",
  ],
  furigana: [
    "誰（だれ）にも見（み）せない",
    "泪（なみだ）があった",
  ],
  romaji: [],
};

export default lyrics;
`,
    );
  });

  it('exports an object with exactly the properties of the LyricsSong type', () => {
    // Guitar tabs are written by hand: the generator has no chord input to export them from.
    const handWrittenOnly = ['guitarTab', 'guitarTabFurigana'];
    const expected = lyricsSongPropertyNames().filter((name) => !handWrittenOnly.includes(name));
    expect(expected.length).toBeGreaterThan(0);

    for (const romajiText of ['', 'dare nimo misenai\nnamida ga atta']) {
      const content = buildLyricsSongFileContent({
        titleEnglish: 'Namida',
      titleJapanese: '涙',
        kanjiText: '誰にも見せない\n泪があった',
        romajiText,
        convertedLines,
      });

      expect([...exportedObjectPropertyNames(content)].sort()).toEqual([...expected].sort());
    }
  });

  it('includes a romaji array, aligned with jp/furigana, when romajiText is present', () => {
    const content = buildLyricsSongFileContent({
      titleEnglish: 'Namida',
      titleJapanese: '涙',
      kanjiText: '誰にも見せない\n泪があった',
      romajiText: 'dare nimo misenai\nnamida ga atta',
      convertedLines,
    });

    expect(content).toContain(
      `  romaji: [
    "dare nimo misenai",
    "namida ga atta",
  ],`,
    );
  });

  it('keeps a blank line between kanji/romaji so the exported romaji stays aligned with convertedLines', () => {
    const content = buildLyricsSongFileContent({
      titleEnglish: 'Namida',
      titleJapanese: '涙',
      kanjiText: '誰にも見せない\n\n泪があった',
      romajiText: 'dare nimo misenai\n\nnamida ga atta',
      convertedLines: [
        { kanji: '誰にも見せない', hiragana: 'だれにもみせない', furigana: '誰（だれ）にも見（み）せない' },
        { kanji: '', hiragana: '', furigana: '' },
        { kanji: '泪があった', hiragana: 'なみだがあった', furigana: '泪（なみだ）があった' },
      ],
    });

    expect(content).toContain(
      `  romaji: [
    "dare nimo misenai",
    "",
    "namida ga atta",
  ],`,
    );
  });

  it('escapes double quotes and backslashes in both titles', () => {
    const content = buildLyricsSongFileContent({
      titleEnglish: 'A "great" song \\ remix',
      titleJapanese: '「すごい」"歌" \\ リミックス',
      kanjiText: '誰にも見せない\n泪があった',
      romajiText: '',
      convertedLines,
    });

    expect(content).toContain('titleEnglish: "A \\"great\\" song \\\\ remix",');
    expect(content).toContain('titleJapanese: "「すごい」\\"歌\\" \\\\ リミックス",');
  });
});

describe('toCamelCaseFileName', () => {
  it('converts a multi-word title to lowerCamelCase', () => {
    expect(toCamelCaseFileName('Beautiful Morning With You')).toBe('beautifulMorningWithYou');
  });

  it('starts with a lowercase letter for a single word', () => {
    expect(toCamelCaseFileName('Namida')).toBe('namida');
  });

  it('normalizes all-caps words and punctuation separators', () => {
    expect(toCamelCaseFileName("  DON'T STOP-the music!! ")).toBe('donTStopTheMusic');
  });

  it('keeps digits and strips accents', () => {
    expect(toCamelCaseFileName('Café 1989 remix')).toBe('cafe1989Remix');
  });

  it('falls back to "lyrics" when the title has no usable characters', () => {
    expect(toCamelCaseFileName('')).toBe('lyrics');
    expect(toCamelCaseFileName('涙')).toBe('lyrics');
  });
});
