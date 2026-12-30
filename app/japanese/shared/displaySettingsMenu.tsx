import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Form } from "react-bootstrap";
import { TextSizeControl } from "./textSizeControl";
import "./displayControls.css";
import "./displaySettingsMenu.css";

// A gear outline: 8 teeth around a ring, with a hole in the middle.
const GEAR_PATH = (() => {
  const teeth = 8;
  const [outer, inner] = [11, 8.2];
  const points: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const half = Math.PI / teeth;
    const at = (r: number, angle: number) => `${(12 + r * Math.cos(angle)).toFixed(2)} ${(12 + r * Math.sin(angle)).toFixed(2)}`;
    points.push(at(inner, a - half * 0.95), at(outer, a - half * 0.5), at(outer, a + half * 0.5), at(inner, a + half * 0.95));
  }
  return `M${points.join(" L")} Z M12 8.5 A3.5 3.5 0 1 0 12 15.5 A3.5 3.5 0 1 0 12 8.5 Z`;
})();

export function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1.25em" height="1.25em" aria-hidden="true" focusable="false">
      <path d={GEAR_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export type DisplaySettingsOption = {
  id: string;
  label: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  // Settings for this option, shown indented beneath it while it is checked.
  children?: DisplaySettingsOption[];
};

// `idPrefix` keeps checkbox ids unique when a page has more than one menu.
function OptionCheck({ option, idPrefix }: { option: DisplaySettingsOption; idPrefix: string }) {
  const expanded = option.checked && !option.disabled && !!option.children?.length;
  return (
    <div className="display-settings-option">
      <Form.Check
        type="checkbox"
        id={`${idPrefix}-${option.id}`}
        label={option.label}
        checked={option.checked}
        disabled={option.disabled}
        onChange={(e) => option.onChange(e.target.checked)}
      />
      {expanded && (
        <div className="display-settings-suboptions">
          {option.children!.map((child) => (
            <OptionCheck key={child.id} option={child} idPrefix={idPrefix} />
          ))}
        </div>
      )}
    </div>
  );
}

type DisplaySettingsMenuProps = {
  // What to show, e.g. Japanese, Romaji.
  options: DisplaySettingsOption[];
  // How to lay it out, e.g. Line by line. Shown as a separate group after `options`.
  layoutOptions?: DisplaySettingsOption[];
  fontSize: number;
  onFontSizeChange: (size: number) => void;
};

// A gear button that opens a panel with the display checkboxes and the text size control.
export function DisplaySettingsMenu({ options, layoutOptions, fontSize, onFontSizeChange }: DisplaySettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="display-settings-menu" ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        className="display-settings-toggle"
        aria-label="Display settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <GearIcon />
      </button>
      {open && (
        <div className="display-settings-panel japanese-display-controls" id={panelId} role="group" aria-label="Display settings">
          {options.map((option) => (
            <OptionCheck key={option.id} option={option} idPrefix={panelId} />
          ))}
          {!!layoutOptions?.length && (
            <div className="display-settings-layout">
              {layoutOptions.map((option) => (
                <OptionCheck key={option.id} option={option} idPrefix={panelId} />
              ))}
            </div>
          )}
          <div className="display-settings-size">
            <TextSizeControl fontSize={fontSize} onChange={onFontSizeChange} />
          </div>
        </div>
      )}
    </div>
  );
}
