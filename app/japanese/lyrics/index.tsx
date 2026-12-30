import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router";
import { Container, Form } from "react-bootstrap";
import { displayTitle, type LyricsSong } from "./src/types";
import { useTextSize, DEFAULT_MAX_FONT_SIZE } from "../shared/textSizeControl";
import { useShowScrollTop, ScrollTopButton } from "../shared/scrollTopButton";
import { usePersistedBooleanSettings } from "../shared/persistedSettings";
import { renderFuriganaText } from "../shared/furiganaRuby";
import { furiganaToKanji } from "../shared/furiganaText";
import { DisplaySettingsMenu } from "../shared/displaySettingsMenu";
import { ParallelTextView, isSeparatorLine, zipLines, type ParallelTextChannel } from "../shared/parallelText";
import { GuitarTab, tabChunksForRows } from "./guitarTab";
import aitai from "./src/aitai";
import bayCity from "./src/bayCity";
import beautifulMorningWithYou from "./src/beautifulMorningWithYou";
import countryroad from "./src/countryroad";
import departure from "./src/departure";
import eikouNoKakehashi from "./src/eikouNoKakehashi";
import itsuka from "./src/itsuka";
import land from "./src/land";
import HaikyouNoSofa from "./src/HaikyouNoSofa";
import nagareboshiKirari from "./src/nagareboshiKirari";
import naminoriJohnny from "./src/naminoriJohnny";
import natsuiro from "./src/natsuiro";
import reason from "./src/reason";
import sabakuNoMerryGoRound from "./src/sabakuNoMerryGoRound";
import senNoYoruWoKoete from "./src/senNoYoruWoKoete";
import stayWithMe from "./src/stayWithMe";
import tegami from "./src/tegami";
import ueWoMuiteArukou from "./src/ueWoMuiteArukou";
import '../shared/displayControls.css';
import './styles.css';

export const songsByKey: Record<string, LyricsSong> = {
  aitai,
  bayCity,
  beautifulMorningWithYou,
  countryroad,
  departure,
  eikouNoKakehashi,
  HaikyouNoSofa,
  itsuka,
  land,
  nagareboshiKirari,
  naminoriJohnny,
  natsuiro,
  reason,
  sabakuNoMerryGoRound,
  senNoYoruWoKoete,
  stayWithMe,
  tegami,
  ueWoMuiteArukou,
};

export const songs: LyricsSong[] = Object.values(songsByKey);

export const TITLE_QUERY_PARAM = "title";

// The `?title=` query parameter holds a song's titleEnglish (matched case-insensitively).
function songForQueryTitle(queryTitle: string | null): LyricsSong | undefined {
  if (queryTitle === null) return undefined;
  const wanted = queryTitle.trim().toLowerCase();
  return songs.find((s) => s.titleEnglish.toLowerCase() === wanted);
}

// v2: Japanese and Furigana became one Japanese column with a Furigana setting, so settings
// saved by the old layout (e.g. showJp: false meaning "no plain-kanji column") don't carry over.
const DISPLAY_SETTINGS_KEY = "practiceNihongoLyrics.displaySettings.v2";

const DEFAULT_DISPLAY_SETTINGS = {
  showJp: true,
  jpFurigana: true,
  showRomaji: false,
  showGuitarTab: false,
  tabFurigana: true,
  lineByLine: false,
};

const SELECTED_SONG_KEY = "practiceNihongoLyrics.selectedSongIndex";

function loadSelectedSongIndex(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(SELECTED_SONG_KEY);
    const parsed = raw === null ? NaN : Number(raw);
    return Number.isInteger(parsed) && parsed >= 0 && parsed < songs.length ? parsed : 0;
  } catch {
    return 0;
  }
}

function isSeparator(line: { jp: string; rom: string }): boolean {
  return isSeparatorLine(line.jp) || isSeparatorLine(line.rom);
}

const FONT_SIZE_KEY = "practiceNihongoLyrics.fontSize";
export const MAX_FONT_SIZE = DEFAULT_MAX_FONT_SIZE;

export default function WebPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTitle = songForQueryTitle(searchParams.get(TITLE_QUERY_PARAM))?.titleEnglish;
  // A valid ?title= query parameter overrides the song saved in localStorage
  // (the effect below then overwrites the saved value).
  const [selectedTitle, setSelectedTitle] = useState(() => queryTitle ?? songs[loadSelectedSongIndex()].titleEnglish);

  useEffect(() => {
    if (queryTitle) setSelectedTitle(queryTitle);
  }, [queryTitle]);

  const selectSong = (title: string) => {
    setSelectedTitle(title);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set(TITLE_QUERY_PARAM, title);
        return next;
      },
      { replace: true }
    );
  };
  const [displaySettings, setDisplaySettings] = usePersistedBooleanSettings(DISPLAY_SETTINGS_KEY, DEFAULT_DISPLAY_SETTINGS);
  const { showJp, jpFurigana, showRomaji, showGuitarTab, tabFurigana, lineByLine } = displaySettings;
  const [fontSize, setFontSize] = useTextSize(FONT_SIZE_KEY, { defaultSize: 30 });
  const showScrollTop = useShowScrollTop();

  const setSetting = (key: keyof typeof DEFAULT_DISPLAY_SETTINGS) => (checked: boolean) =>
    setDisplaySettings((prev) => ({ ...prev, [key]: checked }));

  useEffect(() => {
    const idx = songs.findIndex((s) => s.titleEnglish === selectedTitle);
    window.localStorage.setItem(SELECTED_SONG_KEY, String(idx >= 0 ? idx : 0));
  }, [selectedTitle]);

  const song = useMemo(
    () => songs.find((s) => s.titleEnglish === selectedTitle) ?? songs[0],
    [selectedTitle]
  );

  const hasJp = song.jp.length > 0;
  const hasRomaji = song.romaji.length > 0;
  const hasFurigana = (song.furigana?.length ?? 0) > 0;
  const hasJapanese = hasJp || hasFurigana;
  const plainTab = song.guitarTab?.length ? song.guitarTab : song.guitarTabFurigana?.map(furiganaToKanji);
  const furiganaTab = song.guitarTabFurigana?.length ? song.guitarTabFurigana : undefined;
  const tabLines = useMemo(
    () => (tabFurigana && furiganaTab) || plainTab || [],
    [tabFurigana, furiganaTab, plainTab]
  );
  const hasGuitarTab = tabLines.length > 0;

  const lines = useMemo(
    () => zipLines({ jp: song.jp, rom: song.romaji, furigana: song.furigana }),
    [song]
  );

  // Line by line, each lyric row gets the tab's chords and lyric for that line.
  const tabChunks = useMemo(
    () =>
      tabChunksForRows(
        tabLines,
        lines.map((line) => !isSeparator(line) && !!(line.jp || line.furigana || line.rom).trim())
      ),
    [tabLines, lines]
  );

  type Line = (typeof lines)[number];
  const enabledChannels = useMemo(() => {
    const channels: ParallelTextChannel<Line>[] = [];
    if (hasJapanese && showJp) {
      const useFurigana = hasFurigana && jpFurigana;
      channels.push({
        key: "jp",
        render: (line, idx) =>
          useFurigana ? renderFuriganaText(line.furigana, `furigana-${idx}`) : line.jp || furiganaToKanji(line.furigana),
      });
    }
    if (hasRomaji && showRomaji) {
      channels.push({ key: "romaji", render: (line) => line.rom });
    }
    if (hasGuitarTab && showGuitarTab) {
      channels.push({
        key: "guitar-tab",
        render: (_line, idx) => (tabChunks[idx] ? <GuitarTab lines={tabChunks[idx]} inline /> : null),
        renderColumn: () => <GuitarTab lines={tabLines} />,
      });
    }
    return channels;
  }, [hasJapanese, showJp, hasFurigana, jpFurigana, hasRomaji, showRomaji, hasGuitarTab, showGuitarTab, tabChunks, tabLines]);

  return (
    <div id="japanese-lyrics">
      <Container fluid >
        <div className="lyrics-controls">
          <Form.Select
            value={selectedTitle}
            onChange={(e) => selectSong(e.target.value)}
          >
            {songs.map((s) => (
              <option key={s.titleEnglish} value={s.titleEnglish}>
                {displayTitle(s)}
              </option>
            ))}
          </Form.Select>
          <DisplaySettingsMenu
            options={[
              {
                id: "show-jp",
                label: "Japanese",
                checked: showJp,
                disabled: !hasJapanese,
                onChange: setSetting("showJp"),
                children: [
                  { id: "jp-furigana", label: "Furigana", checked: jpFurigana, disabled: !hasFurigana, onChange: setSetting("jpFurigana") },
                ],
              },
              { id: "show-romaji", label: "Romaji", checked: showRomaji, disabled: !hasRomaji, onChange: setSetting("showRomaji") },
              ...(hasGuitarTab
                ? [
                    {
                      id: "show-guitar-tab",
                      label: "Guitar Tab",
                      checked: showGuitarTab,
                      onChange: setSetting("showGuitarTab"),
                      children: [
                        { id: "tab-furigana", label: "Furigana", checked: tabFurigana, disabled: !furiganaTab, onChange: setSetting("tabFurigana") },
                      ],
                    },
                  ]
                : []),
            ]}
            layoutOptions={[
              { id: "line-by-line", label: "Line by line", checked: lineByLine, onChange: setSetting("lineByLine") },
            ]}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
          />
        </div>
        <hr className="japanese-controls-divider" />
        <ParallelTextView
          lines={lines}
          channels={enabledChannels}
          lineByLine={lineByLine}
          fontSize={fontSize}
          isSeparator={isSeparator}
        />
        <footer className="lyrics-disclaimer">
          <p className="mb-0">
            <strong>Disclaimer:</strong> The song lyrics, translations, and transliterations on this
            page are reproduced solely for academic and educational purposes — specifically, to aid
            in the study of Japanese language reading and comprehension. All rights to the original
            lyrics remain the property of their respective songwriters, publishers, and copyright
            holders. No copyright infringement is intended, and this content is not authorized for
            commercial use or redistribution.
          </p>
        </footer>
      </Container>

      {showScrollTop && <ScrollTopButton floating />}
    </div>
  );
}
