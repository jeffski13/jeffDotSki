import type { FuriganaLine } from './furiganaGenerator';

export interface LyricsSongExportInput {
  titleEnglish: string;
  titleJapanese: string;
  kanjiText: string;
  romajiText: string;
  convertedLines: FuriganaLine[];
}

function escapeForTsString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function formatStringArray(lines: string[]): string {
  return `[\n${lines.map((line) => `    "${escapeForTsString(line)}",`).join('\n')}\n  ]`;
}

// Mirrors the line-up logic buildFuriganaLines uses internally (pairing kanji and romaji lines
// by index) so the exported romaji array stays aligned with jp/furigana, which are derived from
// convertedLines.
function alignedRomajiLines(kanjiText: string, romajiText: string): string[] {
  const kanjiLines = kanjiText.split('\n').map((line) => line.trim());
  const romajiLines = romajiText.split('\n').map((line) => line.trim());
  const lineCount = Math.max(kanjiLines.length, romajiLines.length);

  return Array.from({ length: lineCount }, (_, i) => romajiLines[i] ?? '');
}

export function buildLyricsSongFileContent({ titleEnglish, titleJapanese, kanjiText, romajiText, convertedLines }: LyricsSongExportInput): string {
  const jp = convertedLines.map((line) => line.kanji);
  const furigana = convertedLines.map((line) => line.furigana);

  const fields = [
    `  titleEnglish: "${escapeForTsString(titleEnglish)}",`,
    `  titleJapanese: "${escapeForTsString(titleJapanese)}",`,
    `  jp: ${formatStringArray(jp)},`,
    `  furigana: ${formatStringArray(furigana)},`,
  ];

  const romajiLines = romajiText.trim().length > 0 ? alignedRomajiLines(kanjiText, romajiText) : [];
  fields.push(`  romaji: ${romajiLines.length > 0 ? formatStringArray(romajiLines) : '[]'},`);

  return `import type { LyricsSong } from "./types";\n\nconst lyrics: LyricsSong = {\n${fields.join('\n')}\n};\n\nexport default lyrics;\n`;
}

// Builds a lowerCamelCase file name (without extension) from a title, e.g.
// "Beautiful Morning With You" -> "beautifulMorningWithYou". Accents are stripped and any
// non-alphanumeric characters act as word separators.
export function toCamelCaseFileName(title: string): string {
  const words = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return 'lyrics';
  return words
    .map((word, i) => {
      const lower = word.toLowerCase();
      return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function downloadLyricsSongFile(input: LyricsSongExportInput): void {
  const content = buildLyricsSongFileContent(input);
  const blob = new Blob([content], { type: 'text/typescript' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${toCamelCaseFileName(input.titleEnglish)}.ts`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
