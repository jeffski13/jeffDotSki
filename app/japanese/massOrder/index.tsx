import { useMemo, type ReactNode } from "react";
import { Container } from "react-bootstrap";
import orderOfMass from "./order_of_mass";
import { useTextSize } from "../shared/textSizeControl";
import { useShowScrollTop, ScrollTopButton } from "../shared/scrollTopButton";
import { usePersistedBooleanSettings } from "../shared/persistedSettings";
import { renderFuriganaText } from "../shared/furiganaRuby";
import { furiganaToKanji } from "../shared/furiganaText";
import { ParallelTextView, isSeparatorLine, zipLines, type ParallelTextChannel, type ParallelTextOption } from "../shared/parallelText";
import { renderLines, splitEnglishSentences, splitJapaneseSentences } from "./sentenceBreaks";
import { SectionNav, type SectionNavItem } from "./sectionNav";
import { DisplaySettingsMenu } from "./displaySettingsMenu";
import "./styles.css";

export const DISPLAY_SETTINGS_KEY = "massOrder.displaySettings";
export const FONT_SIZE_KEY = "massOrder.fontSize";

const DEFAULT_DISPLAY_SETTINGS = {
  showFurigana: true,
  showJp: false,
  showEnglish: true,
  lineByLine: false,
  sentenceBreaks: false,
};

// Removes the "------------" around a heading so only its text is shown.
export const stripHeadingDashes = (text: string) => text.replace(/^-+|-+$/g, "").trim();

type Line = { furigana: string; english: string; heading?: "section" | "subsection"; response?: boolean };

// Lines spoken by the congregation ("会：" / "A:" / "R:") get a tinted background.
const RESPONSE_PREFIXES = ["会：", "A:", "R:"];
// Numbered subsection headings (e.g. "7 第一朗読" / "7. First Reading") are shown slightly larger.
export const isNumberedHeading = (text: string) => /^\d/.test(text);

// Speaker labels at the start of a line (e.g. "司：" / "P:") are shown in bold.
const SPEAKER_PREFIXES = ["司：", "会：", "先：", "A:", "P:", "V:", "R:"];
export const splitSpeaker = (text: string): [speaker: string, rest: string] => {
  const prefix = SPEAKER_PREFIXES.find((p) => text.startsWith(p));
  return prefix ? [prefix, text.slice(prefix.length)] : ["", text];
};
const withSpeaker = (text: string, renderRest: (rest: string) => ReactNode): ReactNode => {
  const [speaker, rest] = splitSpeaker(text);
  if (!speaker) return renderRest(text);
  return (
    <>
      <strong className="mass-order-speaker">{speaker}</strong>
      {renderRest(rest)}
    </>
  );
};

export const isResponseText = (text: string) => RESPONSE_PREFIXES.some((prefix) => text.startsWith(prefix));

// The first line of each section (e.g. "THE LITURGY OF THE WORD") is the section heading; other
// dashed lines are subsection headings (e.g. "7. First Reading").
const sections: Line[][][] = orderOfMass.furigana.map((subsections, s) =>
  subsections.map((furigana, sub) =>
    zipLines({ furigana, english: orderOfMass.english[s][sub] }).map((line, idx): Line => {
      if (!isSeparatorLine(line.furigana) && !isSeparatorLine(line.english)) {
        return isResponseText(line.furigana) || isResponseText(line.english) ? { ...line, response: true } : line;
      }
      return {
        furigana: stripHeadingDashes(line.furigana),
        english: stripHeadingDashes(line.english),
        heading: sub === 0 && idx === 0 ? "section" : "subsection",
      };
    }),
  ),
);
export const sectionId = (s: number) => `mass-section-${s}`;
export const subsectionId = (s: number, sub: number) => `mass-subsection-${s}-${sub}`;

// Every section heading followed by its subsection headings, for the section navigator.
export const navItems: SectionNavItem[] = sections.flatMap((subsections, s) =>
  subsections.flatMap((lines, sub) => {
    const toItem = (line: Line, id: string, level: SectionNavItem["level"]): SectionNavItem => ({
      id,
      label: furiganaToKanji(line.furigana),
      labelEn: line.english,
      level,
    });
    const items: SectionNavItem[] = [];
    const headings = lines.filter((line) => line.heading);
    if (sub === 0 && headings[0]?.heading === "section") items.push(toItem(headings.shift()!, sectionId(s), "section"));
    if (headings[0]) items.push(toItem(headings[0], subsectionId(s, sub), "subsection"));
    return items;
  }),
);

const isSeparator = (line: Line) => line.heading !== undefined;
const lineClassName = (line: Line) => {
  if (line.heading === "section") return "mass-order-section-heading";
  if (line.heading && (isNumberedHeading(line.furigana) || isNumberedHeading(line.english))) {
    return "mass-order-numbered-heading";
  }
  if (line.response) return "mass-order-response";
  return undefined;
};

export default function MassOrderPage() {
  const [displaySettings, setDisplaySettings] = usePersistedBooleanSettings(DISPLAY_SETTINGS_KEY, DEFAULT_DISPLAY_SETTINGS);
  const { showFurigana, showJp, showEnglish, lineByLine, sentenceBreaks } = displaySettings;
  const [fontSize, setFontSize] = useTextSize(FONT_SIZE_KEY);
  const showScrollTop = useShowScrollTop();

  const setSetting = (key: keyof typeof DEFAULT_DISPLAY_SETTINGS) => (checked: boolean) =>
    setDisplaySettings((prev) => ({ ...prev, [key]: checked }));

  const enabledChannels = useMemo(() => {
    // With sentence breaks on, each sentence ("。" / ".") starts on a new line within its line.
    // Headings (e.g. "7. First Reading") are never split.
    const splits = (line: Line) => sentenceBreaks && !line.heading;
    const splitJp = (line: Line, text: string) => (splits(line) ? splitJapaneseSentences(text) : [text]);
    const splitEn = (line: Line, text: string) => (splits(line) ? splitEnglishSentences(text) : [text]);
    const channels: ParallelTextChannel<Line>[] = [];
    if (showFurigana) {
      channels.push({
        key: "furigana",
        render: (line, idx) =>
          withSpeaker(line.furigana, (rest) => renderFuriganaText(splitJp(line, rest).join("\n"), `furigana-${idx}`)),
      });
    }
    if (showJp) {
      channels.push({
        key: "jp",
        render: (line) => withSpeaker(furiganaToKanji(line.furigana), (rest) => renderLines(splitJp(line, rest))),
      });
    }
    if (showEnglish) {
      channels.push({ key: "english", render: (line) => withSpeaker(line.english, (rest) => renderLines(splitEn(line, rest))) });
    }
    return channels;
  }, [showFurigana, showJp, showEnglish, sentenceBreaks]);

  const displayOptions: ParallelTextOption[] = [
    { id: "show-furigana", label: "Furigana", checked: showFurigana, onChange: setSetting("showFurigana") },
    { id: "show-jp", label: "Japanese", checked: showJp, onChange: setSetting("showJp") },
    { id: "show-english", label: "English", checked: showEnglish, onChange: setSetting("showEnglish") },
    { id: "line-by-line", label: "Line by line", checked: lineByLine, onChange: setSetting("lineByLine") },
    { id: "sentence-breaks", label: "Separate Sentences", checked: sentenceBreaks, onChange: setSetting("sentenceBreaks") },
  ];
  // The display checkboxes and text size live behind a gear to the right of each section navigator.
  const settingsMenu = (hidden: boolean) => (
    <DisplaySettingsMenu options={displayOptions} fontSize={fontSize} onFontSizeChange={setFontSize} hidden={hidden} />
  );

  return (
    <div id="japanese-mass-order">
      <Container fluid>
        <h1 className="mass-order-title">
          <span lang="ja">ミサの式次第</span> <span className="mass-order-title-en">Order of Mass</span>
        </h1>
        <hr className="japanese-controls-divider" />
        {/* Hidden (keeping its space) while the fixed navigator below is shown. */}
        <SectionNav items={navItems} inline hidden={showScrollTop} trailing={settingsMenu(showScrollTop)} />
        {sections.map((subsections, s) => (
          <section key={s} id={sectionId(s)} className="mass-order-section">
            {s > 0 && <hr className="mass-order-section-divider" />}
            {subsections.map((lines, sub) => (
              <div key={sub} id={subsectionId(s, sub)} className="mass-order-subsection">
                <ParallelTextView
                  lines={lines}
                  channels={enabledChannels}
                  lineByLine={lineByLine}
                  fontSize={fontSize}
                  isSeparator={isSeparator}
                  lineClassName={lineClassName}
                  alignLines
                />
              </div>
            ))}
          </section>
        ))}
      </Container>

      {/* Like the back-to-top button, the section navigator appears once you start scrolling. */}
      {showScrollTop && <SectionNav items={navItems} trailing={settingsMenu(false)} />}
      {showScrollTop && <ScrollTopButton floating />}
    </div>
  );
}
