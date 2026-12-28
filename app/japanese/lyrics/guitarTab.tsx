import type { ReactNode } from "react";
import { hasFurigana, splitFurigana } from "../shared/furiganaText";

const CHORD = /^[A-G][#b]?(m|maj|min|dim|aug|sus)?\d*(\/[A-G][#b]?)?$/;
const REPEAT = /^x\d+$/;

/** A line made only of chord names (and repeat marks like "x4"), as opposed to a lyric line. */
export function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => CHORD.test(t) || REPEAT.test(t)) && tokens.some((t) => CHORD.test(t));
}

/** A section heading such as "[Chorus]". */
export function isSectionLine(line: string): boolean {
  return /^\[[^\]]+\]$/.test(line.trim());
}

function isTabSeparator(line: string): boolean {
  return line.startsWith("---");
}

/** A line of sung words, as opposed to chords, a heading, a separator or a blank line. */
export function isTabLyricLine(line: string): boolean {
  return !!line.trim() && !isChordLine(line) && !isSectionLine(line) && !isTabSeparator(line);
}

/**
 * Splits a tab into one chunk per lyric row, for showing it line by line next to the lyrics.
 * The tab's lyric lines are paired with the lyric rows in order (`isLyricRow` is false for
 * separators and blank rows); each chunk holds a lyric line with the chords and headings
 * above it. Separators are dropped, since the lyrics show their own. Anything after the last
 * pairing (trailing chords, or extra tab lyric lines) is added to the last lyric row.
 */
export function tabChunksForRows(tab: string[], isLyricRow: boolean[]): (string[] | null)[] {
  const chunks: (string[] | null)[] = isLyricRow.map(() => null);
  const lyricRows = isLyricRow.flatMap((isLyric, idx) => (isLyric ? [idx] : []));
  if (lyricRows.length === 0) return chunks;

  let pending: string[] = [];
  let next = 0;
  for (const line of tab) {
    if (isTabSeparator(line)) continue;
    pending.push(line);
    if (isTabLyricLine(line) && next < lyricRows.length) {
      chunks[lyricRows[next++]] = pending;
      pending = [];
    }
  }
  if (pending.length > 0) {
    const last = lyricRows[Math.max(next, 1) - 1];
    chunks[last] = [...(chunks[last] ?? []), ...pending];
  }
  return chunks;
}

function lineClass(line: string): string {
  if (isSectionLine(line)) return "guitar-tab-line guitar-tab-section";
  if (isChordLine(line)) return "guitar-tab-line guitar-tab-chords";
  if (hasFurigana(line)) return "guitar-tab-line guitar-tab-furigana";
  return "guitar-tab-line";
}

// Readings are positioned above their kanji without taking width, so each lyric keeps the
// same columns as its plain text and the chord line above still lines up.
function renderLine(line: string, key: string): ReactNode {
  if (!line) return "\u00a0";
  if (isChordLine(line) || isSectionLine(line) || !hasFurigana(line)) return line;
  return splitFurigana(line).map((segment, idx) =>
    segment.reading === undefined ? (
      segment.text
    ) : (
      <span key={`${key}-${idx}`} className="guitar-tab-ruby">
        {segment.text}
        <span className="guitar-tab-rt">{segment.reading}</span>
      </span>
    )
  );
}

type GuitarTabProps = {
  lines: string[];
  fontSize?: number;
  // Rendered with spans instead of divs, so the tab can sit inside a lyric line's <p>.
  inline?: boolean;
};

// Chord lines are aligned to the lyric below them with spaces, assuming each
// Japanese character is two monospaced columns wide, so whitespace is preserved.
export function GuitarTab({ lines, fontSize, inline = false }: GuitarTabProps) {
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      className={inline ? "guitar-tab guitar-tab--inline" : "guitar-tab"}
      style={fontSize === undefined ? undefined : { fontSize: `${fontSize}px` }}
    >
      {lines.map((line, idx) => (
        <Tag key={idx} className={lineClass(line)}>
          {renderLine(line, `tab-${idx}`)}
        </Tag>
      ))}
    </Tag>
  );
}
