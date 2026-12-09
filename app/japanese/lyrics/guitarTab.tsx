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
  fontSize: number;
};

// Chord lines are aligned to the lyric below them with spaces, assuming each
// Japanese character is two monospaced columns wide, so whitespace is preserved.
export function GuitarTab({ lines, fontSize }: GuitarTabProps) {
  return (
    <div className="guitar-tab" style={{ fontSize: `${fontSize}px` }}>
      {lines.map((line, idx) => (
        <div key={idx} className={lineClass(line)}>
          {renderLine(line, `tab-${idx}`)}
        </div>
      ))}
    </div>
  );
}
