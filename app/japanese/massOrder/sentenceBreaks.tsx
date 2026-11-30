import { Fragment, type ReactNode } from "react";

// Splits Japanese text after each "。" so every sentence starts on its own line.
export function splitJapaneseSentences(text: string): string[] {
  return text.split(/(?<=。)\s*/).filter(Boolean);
}

// Splits English text after each "." followed by a space, so every sentence starts on its own
// line. A single capital letter before the period (the "N." name placeholder) isn't a sentence end.
export function splitEnglishSentences(text: string): string[] {
  return text.split(/(?<=\.)(?<!\b[A-Z]\.)\s+/).filter(Boolean);
}

// Renders lines of plain text separated by <br>.
export function renderLines(lines: string[]): ReactNode {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));
}
