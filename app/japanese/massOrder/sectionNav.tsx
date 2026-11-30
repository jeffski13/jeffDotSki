import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./sectionNav.css";

export type SectionNavItem = {
  // id of the element to scroll to.
  id: string;
  label: string;
  labelEn: string;
  // "section" items are the main parts of the Mass; prev/next jump between them.
  level: "section" | "subsection";
};

// How far below the top of the viewport an item's top can be and still count as "current": below
// the site's 55px NavBar and the fixed navigator, so an item just scrolled to (see scroll-margin-top in sectionNav.css) is current.
export const CURRENT_OFFSET = 160;

// Index of the last item whose element has scrolled to (or past) near the top of the viewport.
export function findCurrentIndex(ids: string[], offset: number = CURRENT_OFFSET): number {
  let current = 0;
  ids.forEach((id, i) => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= offset) current = i;
  });
  return current;
}

// Tracks which item is current as the page scrolls.
export function useCurrentIndex(ids: string[]): number {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCurrent(findCurrentIndex(ids)));
    };
    setCurrent(findCurrentIndex(ids));
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids]);
  return current;
}

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

type SectionNavProps = {
  items: SectionNavItem[];
  // Places it in the page flow (e.g. under the controls) instead of fixed to the top of the screen.
  inline?: boolean;
  // Hides it while keeping the space it takes up, so the content below doesn't move.
  hidden?: boolean;
  // Shown to the right of the bar (e.g. a settings button).
  trailing?: ReactNode;
};

// A bar for moving through the page: previous/next main section, and a menu of every section and
// subsection that shows where you are.
export function SectionNav({ items, inline = false, hidden = false, trailing }: SectionNavProps) {
  const menuId = useId();
  const ids = useRef(items.map((item) => item.id)).current;
  const current = useCurrentIndex(ids);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (hidden) setOpen(false);
  }, [hidden]);
  const rootRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  // The main section containing the current item.
  const currentSection = items.reduce((found, item, i) => (item.level === "section" && i <= current ? i : found), 0);
  const sectionIndexes = items.flatMap((item, i) => (item.level === "section" ? [i] : []));
  const position = sectionIndexes.indexOf(currentSection);
  const prev = sectionIndexes[position - 1];
  const next = sectionIndexes[position + 1];

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  const goTo = (index: number) => {
    scrollToId(items[index].id);
    close(false);
  };

  const sectionItem = items[currentSection];

  return (
    <div
      className={["mass-section-nav", `mass-section-nav--${inline ? "inline" : "fixed"}`, hidden && "mass-section-nav--hidden"]
        .filter(Boolean)
        .join(" ")}
      aria-hidden={hidden || undefined}
    >
      <nav className="mass-section-nav-bar" aria-label="Mass sections" ref={rootRef}>
        <button
          type="button"
          className="mass-section-nav-btn"
          aria-label="Previous section"
          disabled={prev === undefined}
          onClick={() => prev !== undefined && goTo(prev)}
        >
          ‹
        </button>
        <button
          type="button"
          ref={toggleRef}
          className="mass-section-nav-toggle"
          aria-label={`Sections, current: ${sectionItem?.labelEn ?? ""}`}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="mass-section-nav-current" lang="ja">
            {sectionItem?.label}
          </span>
          <span className="mass-section-nav-current mass-section-nav-en">{sectionItem?.labelEn}</span>
        </button>
        <button
          type="button"
          className="mass-section-nav-btn"
          aria-label="Next section"
          disabled={next === undefined}
          onClick={() => next !== undefined && goTo(next)}
        >
          ›
        </button>
        {open && (
          <ul className="mass-section-nav-menu" id={menuId} ref={menuRef}>
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`mass-section-nav-item mass-section-nav-item--${item.level}`}
                  aria-current={i === current ? "true" : undefined}
                  onClick={() => goTo(i)}
                >
                  <span lang="ja">{item.label}</span>
                  <span className="mass-section-nav-en">{item.labelEn}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>
      {trailing}
    </div>
  );
}
