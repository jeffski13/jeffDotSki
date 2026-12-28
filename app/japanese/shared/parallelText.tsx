import { useRef, type ReactNode } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { TextSizeControl } from './textSizeControl';
import { charFromPoint, selectWordAt } from './wordSelect';
import './displayControls.css';
import './parallelText.css';

// One kind of text shown for every line (e.g. furigana, romaji, English).
export type ParallelTextChannel<T> = {
  key: string;
  // One line's text. Line by line, a null result leaves the channel out of that line's group.
  render: (line: T, idx: number) => ReactNode;
  // Side by side, replaces the per-line rendering with this one block, for text whose lines
  // don't match the other channels' lines (e.g. a guitar tab). Not supported with alignLines.
  renderColumn?: () => ReactNode;
};

// Lines starting with dashes (e.g. "------------Chorus------------") are section separators.
export function isSeparatorLine(text: string | undefined): boolean {
  return !!text && text.startsWith('---');
}

// Turns parallel arrays ({ jp: [...], romaji: [...] }) into one record per line, padding
// shorter arrays with "" so every line has a value for every key.
export function zipLines<K extends string>(columns: Record<K, string[] | undefined>): Record<K, string>[] {
  const keys = Object.keys(columns) as K[];
  const length = Math.max(0, ...keys.map((k) => columns[k]?.length ?? 0));
  return Array.from({ length }, (_, i) => {
    const line = {} as Record<K, string>;
    for (const k of keys) line[k] = columns[k]?.[i] ?? '';
    return line;
  });
}

type ParallelTextViewProps<T> = {
  lines: T[];
  channels: ParallelTextChannel<T>[];
  // true: each line's channels are stacked together. false: each channel is its own column.
  lineByLine: boolean;
  fontSize: number;
  isSeparator?: (line: T) => boolean;
  // Extra class names for a line, e.g. to style some separators differently.
  lineClassName?: (line: T) => string | undefined;
  // Side by side: start each line at the same height in every column (each row is as tall as its
  // tallest line), instead of letting each column flow on its own.
  alignLines?: boolean;
};

// Shows the same text in several forms, either side by side in columns or interleaved line by line.
// Tapping a kanji selects the word around it (kanji run + trailing hiragana) so it can be looked up.
export function ParallelTextView<T>({ lines, channels, lineByLine, fontSize, isSeparator, lineClassName, alignLines = false }: ParallelTextViewProps<T>) {
  const lastAutoSelection = useRef<string | null>(null);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const line = (e.target as HTMLElement).closest?.('.parallel-text-line');
    if (!line) return;
    const selection = window.getSelection();
    // Don't clobber a selection the user just made by dragging.
    if (selection && !selection.isCollapsed && selection.toString() !== lastAutoSelection.current) return;
    const hit = charFromPoint(document, e.clientX, e.clientY);
    if (!hit || !line.contains(hit.node)) return;
    if (selectWordAt(line, hit.node, hit.offset)) {
      lastAutoSelection.current = window.getSelection()?.toString() ?? null;
    }
  };

  const lineClass = (line: T) =>
    ['parallel-text-line', isSeparator?.(line) && 'parallel-text-separator', lineClassName?.(line)]
      .filter(Boolean)
      .join(' ');

  const colWidth = channels.length > 0 ? Math.floor(12 / channels.length) : 12;

  return (
    <div className="parallel-text" style={{ fontSize: `${fontSize}px` }} onClick={handleClick}>
      {lineByLine ? (
        lines.map((line, idx) => (
          <div key={idx} className="parallel-text-group">
            {channels.map((channel) => {
              const content = channel.render(line, idx);
              return content === null ? null : (
                <p key={channel.key} className={lineClass(line)}>
                  {content}
                </p>
              );
            })}
          </div>
        ))
      ) : (
        <Row
          className={alignLines ? 'parallel-text-columns parallel-text-columns--aligned' : 'parallel-text-columns'}
          style={alignLines ? ({ '--parallel-text-rows': lines.length } as React.CSSProperties) : undefined}
        >
          {channels.map((channel) =>
            channel.renderColumn ? (
              <Col key={channel.key} xs={12} md={colWidth} className="parallel-text-column parallel-text-column--whole">
                {channel.renderColumn()}
              </Col>
            ) : (
              <Col key={channel.key} xs={12} md={colWidth} className="parallel-text-column">
                {lines.map((line, idx) => (
                  <p key={idx} className={lineClass(line)}>
                    {channel.render(line, idx)}
                  </p>
                ))}
              </Col>
            )
          )}
        </Row>
      )}
    </div>
  );
}

export type ParallelTextOption = {
  id: string;
  label: ReactNode;
  // Shown in place of `label` on small screens, e.g. "Rom" for "Romaji". Needs a string `label`.
  shortLabel?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  // Settings for this option, shown indented beneath it while it is checked.
  children?: ParallelTextOption[];
};

function ParallelTextOptionCheck({ option }: { option: ParallelTextOption }) {
  const expanded = option.checked && !option.disabled && !!option.children?.length;
  return (
    <div className="parallel-text-option">
      <Form.Check
        type="checkbox"
        id={option.id}
        label={
          option.shortLabel ? (
            <>
              <span className="parallel-text-label-full">{option.label}</span>
              <span className="parallel-text-label-short" aria-hidden="true">{option.shortLabel}</span>
            </>
          ) : (
            option.label
          )
        }
        aria-label={option.shortLabel && typeof option.label === 'string' ? option.label : undefined}
        checked={option.checked}
        disabled={option.disabled}
        onChange={(e) => option.onChange(e.target.checked)}
      />
      {expanded && (
        <div className="parallel-text-suboptions">
          {option.children!.map((child) => (
            <ParallelTextOptionCheck key={child.id} option={child} />
          ))}
        </div>
      )}
    </div>
  );
}

type ParallelTextControlsProps = {
  // Shown at the start of the controls row, e.g. a song picker or a page title.
  leading?: ReactNode;
  // What to show, e.g. Japanese, Romaji.
  options: ParallelTextOption[];
  // How to lay it out, e.g. Line by line. Shown as a separate group after `options`.
  layoutOptions?: ParallelTextOption[];
  fontSize: number;
  onFontSizeChange: (size: number) => void;
};

// The controls row above a ParallelTextView: optional leading content, display checkboxes and text size.
export function ParallelTextControls({ leading, options, layoutOptions, fontSize, onFontSizeChange }: ParallelTextControlsProps) {
  return (
    <>
      <Row className="mb-3 align-items-center parallel-text-controls japanese-display-controls">
        {leading && (
          <Col xs="auto" className="parallel-text-leading-col">
            {leading}
          </Col>
        )}
        <Col xs="auto" className="parallel-text-checkbox-col">
          <div className="parallel-text-checkbox-sections">
            <div className="parallel-text-checkbox-group">
              {options.map((option) => (
                <ParallelTextOptionCheck key={option.id} option={option} />
              ))}
            </div>
            {!!layoutOptions?.length && (
              <div className="parallel-text-checkbox-group parallel-text-checkbox-group--layout">
                {layoutOptions.map((option) => (
                  <ParallelTextOptionCheck key={option.id} option={option} />
                ))}
              </div>
            )}
          </div>
        </Col>
        <Col xs="auto" className="parallel-text-size-col">
          <TextSizeControl fontSize={fontSize} onChange={onFontSizeChange} />
        </Col>
      </Row>
      <hr className="japanese-controls-divider" />
    </>
  );
}
