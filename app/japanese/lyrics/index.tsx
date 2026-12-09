import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router";
import { Container, Form } from "react-bootstrap";
import { displayTitle, type LyricsSong } from "./src/types";
import { useTextSize, DEFAULT_MAX_FONT_SIZE } from "../shared/textSizeControl";
import { useShowScrollTop, ScrollTopButton } from "../shared/scrollTopButton";
import { usePersistedBooleanSettings } from "../shared/persistedSettings";
import { renderFuriganaText } from "../shared/furiganaRuby";
import { furiganaToKanji } from "../shared/furiganaText";
import { ParallelTextControls, ParallelTextView, isSeparatorLine, zipLines, type ParallelTextChannel } from "../shared/parallelText";
import { GuitarTab } from "./guitarTab";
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

const DISPLAY_SETTINGS_KEY = "practiceNihongoLyrics.displaySettings";

const DEFAULT_DISPLAY_SETTINGS = {
  showJp: false,
  showFurigana: true,
  showRomaji: false,
  showGuitarTab: false,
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
  const { showJp, showFurigana, showRomaji, showGuitarTab, lineByLine } = displaySettings;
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
  const plainTab = song.guitarTab?.length ? song.guitarTab : song.guitarTabFurigana?.map(furiganaToKanji);
  const furiganaTab = song.guitarTabFurigana?.length ? song.guitarTabFurigana : undefined;
  // The Furigana checkbox picks the tab with readings when the song has one.
  const tabLines = (showFurigana && furiganaTab) || plainTab || [];
  const hasGuitarTab = tabLines.length > 0;

  const lines = useMemo(
    () => zipLines({ jp: song.jp, rom: song.romaji, furigana: song.furigana }),
    [song]
  );

  type Line = (typeof lines)[number];
  const enabledChannels = useMemo(() => {
    const channels: ParallelTextChannel<Line>[] = [];
    if (hasFurigana && showFurigana) {
      channels.push({ key: "furigana", render: (line, idx) => renderFuriganaText(line.furigana, `furigana-${idx}`) });
    }
    if (hasJp && showJp) {
      channels.push({ key: "jp", render: (line) => line.jp });
    }
    if (hasRomaji && showRomaji) {
      channels.push({ key: "romaji", render: (line) => line.rom });
    }
    return channels;
  }, [hasFurigana, showFurigana, hasJp, showJp, hasRomaji, showRomaji]);

  return (
    <div id="japanese-lyrics">
      <Container fluid >
        <ParallelTextControls
          leading={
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
          }
          options={[
            { id: "show-jp", label: "Japanese", checked: showJp, disabled: !hasJp, onChange: setSetting("showJp") },
            { id: "show-furigana", label: "Furigana", checked: showFurigana, disabled: !hasFurigana, onChange: setSetting("showFurigana") },
            { id: "show-romaji", label: "Romaji ", checked: showRomaji, disabled: !hasRomaji, onChange: setSetting("showRomaji") },
            ...(hasGuitarTab
              ? [{ id: "show-guitar-tab", label: "Guitar Tab", checked: showGuitarTab, onChange: setSetting("showGuitarTab") }]
              : []),
            { id: "line-by-line", label: "Line by line", checked: lineByLine, onChange: setSetting("lineByLine") },
          ]}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
        />
        {hasGuitarTab && showGuitarTab ? (
          // The tab already contains the lyrics, so it replaces the lyric columns.
          <GuitarTab lines={tabLines} fontSize={fontSize} />
        ) : (
          <ParallelTextView
            lines={lines}
            channels={enabledChannels}
            lineByLine={lineByLine}
            fontSize={fontSize}
            isSeparator={(line) => isSeparatorLine(line.jp) || isSeparatorLine(line.rom)}
          />
        )}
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
