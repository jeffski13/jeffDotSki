/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent, act } from '@testing-library/react';
import { SectionNav, findCurrentIndex, type SectionNavItem } from './sectionNav';

const items: SectionNavItem[] = [
  { id: 'a', label: '開祭', labelEn: 'INTRO', level: 'section' },
  { id: 'a1', label: '1 入祭の歌', labelEn: '1. Entrance', level: 'subsection' },
  { id: 'b', label: 'ことばの典礼', labelEn: 'WORD', level: 'section' },
  { id: 'b1', label: '7 第一朗読', labelEn: '7. First Reading', level: 'subsection' },
  { id: 'c', label: '閉祭', labelEn: 'CONCLUDING', level: 'section' },
];

// Renders an element per item whose top (relative to the viewport) comes from `tops`.
let tops: Record<string, number> = {};
const scrollIntoView = vi.fn();
function Page() {
  return (
    <>
      {items.map((item) => (
        <div key={item.id} id={item.id} />
      ))}
      <SectionNav items={items} />
    </>
  );
}

beforeEach(() => {
  scrollIntoView.mockClear();
  window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
  vi.spyOn(window.HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return { top: tops[this.id] ?? 9999 } as DOMRect;
  });
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  // Scrolled to the top: every item is below the fold except the first.
  tops = { a: 0, a1: 200, b: 2000, b1: 2400, c: 4000 };
});

afterEach(() => vi.restoreAllMocks());

const scrollTo = (next: Record<string, number>) => {
  tops = next;
  act(() => window.dispatchEvent(new Event('scroll')));
};
const scrolledIds = () => scrollIntoView.mock.contexts.map((el) => (el as HTMLElement).id);

describe('findCurrentIndex', () => {
  it('picks the last item at or above the offset', () => {
    render(<Page />);
    expect(findCurrentIndex(items.map((i) => i.id))).toBe(0);
    tops = { a: -3000, a1: -2800, b: -100, b1: 50, c: 900 };
    expect(findCurrentIndex(items.map((i) => i.id))).toBe(3);
  });

  it('defaults to the first item and ignores missing elements', () => {
    expect(findCurrentIndex(['missing'])).toBe(0);
  });
});

describe('SectionNav', () => {
  it('is fixed by default and can be placed inline', () => {
    const { container, rerender } = render(<SectionNav items={items} />);
    expect(container.firstElementChild).toHaveClass('mass-section-nav--fixed');
    rerender(<SectionNav items={items} inline />);
    expect(container.firstElementChild).toHaveClass('mass-section-nav--inline');
  });

  it('can be hidden while keeping its place, closing its menu', () => {
    const { container, rerender } = render(<SectionNav items={items} inline />);
    fireEvent.click(screen.getByRole('button', { name: /^Sections/ }));
    expect(screen.getByRole('list')).toBeInTheDocument();

    rerender(<SectionNav items={items} inline hidden />);
    const nav = container.firstElementChild!;
    expect(nav).toHaveClass('mass-section-nav--inline', 'mass-section-nav--hidden');
    expect(nav).toHaveAttribute('aria-hidden', 'true');
    expect(nav.querySelector('ul')).toBeNull();

    rerender(<SectionNav items={items} inline />);
    expect(nav).not.toHaveClass('mass-section-nav--hidden');
    expect(nav.querySelector('ul')).toBeNull();
  });

  it('gives each navigator its own menu id', () => {
    render(
      <>
        <SectionNav items={items} inline />
        <SectionNav items={items} />
      </>,
    );
    const toggles = screen.getAllByRole('button', { name: /^Sections/ });
    toggles.forEach((t) => fireEvent.click(t));
    const ids = toggles.map((t) => t.getAttribute('aria-controls'));
    expect(new Set(ids).size).toBe(2);
    ids.forEach((id) => expect(document.getElementById(id!)).toHaveRole('list'));
  });

  it('shows the current main section and follows scrolling', () => {
    render(<Page />);
    const toggle = screen.getByRole('button', { name: /^Sections/ });
    expect(toggle).toHaveTextContent('開祭');
    expect(screen.getByLabelText('Previous section')).toBeDisabled();

    // Inside "7. First Reading": the main section shown is still ことばの典礼.
    scrollTo({ a: -3000, a1: -2800, b: -400, b1: 10, c: 1600 });
    expect(toggle).toHaveTextContent('ことばの典礼');
    expect(toggle).toHaveAccessibleName('Sections, current: WORD');

    scrollTo({ a: -5000, a1: -4800, b: -2000, b1: -1600, c: 0 });
    expect(toggle).toHaveTextContent('閉祭');
    expect(screen.getByLabelText('Next section')).toBeDisabled();
  });

  it('jumps to the previous and next main section', () => {
    render(<Page />);
    fireEvent.click(screen.getByLabelText('Next section'));
    expect(scrolledIds()).toEqual(['b']);

    scrollTo({ a: -3000, a1: -2800, b: -400, b1: 10, c: 1600 });
    fireEvent.click(screen.getByLabelText('Next section'));
    fireEvent.click(screen.getByLabelText('Previous section'));
    expect(scrolledIds()).toEqual(['b', 'c', 'a']);
  });

  it('lists every section and subsection, marking the current one', () => {
    render(<Page />);
    const toggle = screen.getByRole('button', { name: /^Sections/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    scrollTo({ a: -3000, a1: -2800, b: -400, b1: 10, c: 1600 });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const entries = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(entries).toEqual(['開祭INTRO', '1 入祭の歌1. Entrance', 'ことばの典礼WORD', '7 第一朗読7. First Reading', '閉祭CONCLUDING']);
    const current = screen.getByRole('button', { name: /First Reading/ });
    expect(current).toHaveAttribute('aria-current', 'true');
    // The menu scrolls the current entry into view.
    expect(scrollIntoView.mock.contexts).toContain(current);
  });

  it('scrolls to an entry and closes the menu when one is picked', () => {
    render(<Page />);
    fireEvent.click(screen.getByRole('button', { name: /^Sections/ }));
    scrollIntoView.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /First Reading/ }));
    expect(scrolledIds()).toEqual(['b1']);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('closes the menu with Escape (returning focus) or a tap outside', () => {
    render(<Page />);
    const toggle = screen.getByRole('button', { name: /^Sections/ });
    fireEvent.click(toggle);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();

    fireEvent.click(toggle);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    fireEvent.click(toggle);
    fireEvent.pointerDown(screen.getByRole('button', { name: /First Reading/ }));
    expect(screen.getByRole('list')).toBeInTheDocument();
  });
});
