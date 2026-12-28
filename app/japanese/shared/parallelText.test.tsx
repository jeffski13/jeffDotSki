/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react';
import {
  ParallelTextView,
  ParallelTextControls,
  isSeparatorLine,
  zipLines,
  type ParallelTextChannel,
} from './parallelText';

describe('isSeparatorLine', () => {
  it('detects lines that start with dashes', () => {
    expect(isSeparatorLine('------------Chorus------------')).toBe(true);
  });

  it('rejects normal, empty and missing lines', () => {
    expect(isSeparatorLine('hello')).toBe(false);
    expect(isSeparatorLine('-- only two')).toBe(false);
    expect(isSeparatorLine('')).toBe(false);
    expect(isSeparatorLine(undefined)).toBe(false);
  });
});

describe('zipLines', () => {
  it('combines parallel arrays into one record per line', () => {
    expect(zipLines({ a: ['1', '2'], b: ['x', 'y'] })).toEqual([
      { a: '1', b: 'x' },
      { a: '2', b: 'y' },
    ]);
  });

  it('pads shorter or missing arrays with empty strings', () => {
    expect(zipLines({ a: ['1', '2', '3'], b: ['x'], c: undefined })).toEqual([
      { a: '1', b: 'x', c: '' },
      { a: '2', b: '', c: '' },
      { a: '3', b: '', c: '' },
    ]);
  });

  it('returns no lines when every array is empty', () => {
    expect(zipLines({ a: [], b: undefined })).toEqual([]);
  });
});

describe('ParallelTextView', () => {
  const lines = zipLines({ jp: ['---A---', 'こんにちは'], en: ['---A---', 'Hello'] });
  type Line = (typeof lines)[number];
  const channels: ParallelTextChannel<Line>[] = [
    { key: 'jp', render: (line) => line.jp },
    { key: 'en', render: (line) => line.en },
  ];
  const isSeparator = (line: Line) => isSeparatorLine(line.jp);

  it('renders one column per channel, each with every line', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} isSeparator={isSeparator} />
    );
    const columns = container.querySelectorAll('.parallel-text-column');
    expect(columns).toHaveLength(2);
    expect(Array.from(columns[0].querySelectorAll('.parallel-text-line')).map((p) => p.textContent)).toEqual([
      '---A---',
      'こんにちは',
    ]);
    expect(Array.from(columns[1].querySelectorAll('.parallel-text-line')).map((p) => p.textContent)).toEqual([
      '---A---',
      'Hello',
    ]);
    expect(container.querySelectorAll('.parallel-text-group')).toHaveLength(0);
  });

  it('splits the 12-column grid evenly between channels', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} />
    );
    container.querySelectorAll('.parallel-text-column').forEach((col) => expect(col).toHaveClass('col-md-6'));
  });

  it('groups every channel of a line together in line by line mode', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine fontSize={16} />
    );
    expect(container.querySelectorAll('.parallel-text-column')).toHaveLength(0);
    const groups = container.querySelectorAll('.parallel-text-group');
    expect(groups).toHaveLength(2);
    expect(Array.from(groups[1].querySelectorAll('.parallel-text-line')).map((p) => p.textContent)).toEqual([
      'こんにちは',
      'Hello',
    ]);
  });

  it('marks separator lines', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} isSeparator={isSeparator} />
    );
    const separators = container.querySelectorAll('.parallel-text-separator');
    expect(separators).toHaveLength(2);
    separators.forEach((p) => expect(p.textContent).toBe('---A---'));
  });

  it('adds extra line class names in both layouts', () => {
    const lineClassName = (line: Line) => (isSeparator(line) ? 'big-heading' : undefined);
    for (const lineByLine of [false, true]) {
      const { container, unmount } = render(
        <ParallelTextView
          lines={lines}
          channels={channels}
          lineByLine={lineByLine}
          fontSize={16}
          isSeparator={isSeparator}
          lineClassName={lineClassName}
        />
      );
      const headings = container.querySelectorAll('.big-heading');
      expect(headings).toHaveLength(2);
      headings.forEach((p) => expect(p).toHaveClass('parallel-text-line', 'parallel-text-separator'));
      expect(container.querySelectorAll('.parallel-text-line:not(.big-heading)')).toHaveLength(2);
      unmount();
    }
  });

  it('aligns lines across columns only when asked to', () => {
    const { container, rerender } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} />
    );
    const row = () => container.querySelector('.parallel-text-columns') as HTMLElement;
    expect(row()).not.toHaveClass('parallel-text-columns--aligned');
    expect(row().style.getPropertyValue('--parallel-text-rows')).toBe('');

    rerender(<ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} alignLines />);
    expect(row()).toHaveClass('parallel-text-columns', 'parallel-text-columns--aligned');
    // One grid row per line; the columns and their lines are still rendered the same way.
    expect(row().style.getPropertyValue('--parallel-text-rows')).toBe('2');
    const columns = container.querySelectorAll('.parallel-text-column');
    expect(columns).toHaveLength(2);
    columns.forEach((col) => expect(col.querySelectorAll('.parallel-text-line')).toHaveLength(2));
  });

  it('ignores alignLines in line by line mode', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine fontSize={16} alignLines />
    );
    expect(container.querySelector('.parallel-text-columns--aligned')).toBeNull();
    expect(container.querySelectorAll('.parallel-text-group')).toHaveLength(2);
  });

  it('applies the font size', () => {
    const { container } = render(
      <ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={22} />
    );
    expect((container.querySelector('.parallel-text') as HTMLElement).style.fontSize).toBe('22px');
  });
});

describe('ParallelTextControls', () => {
  it('renders the leading content, checkboxes and text size control', () => {
    const onChange = vi.fn();
    const onFontSizeChange = vi.fn();
    render(
      <ParallelTextControls
        leading={<span>Title here</span>}
        options={[
          { id: 'opt-a', label: 'Option A', checked: true, onChange },
          { id: 'opt-b', label: 'Option B', checked: false, disabled: true, onChange },
        ]}
        fontSize={16}
        onFontSizeChange={onFontSizeChange}
      />
    );

    expect(screen.getByText('Title here')).toBeInTheDocument();
    expect(screen.getByLabelText('Option A')).toBeChecked();
    expect(screen.getByLabelText('Option B')).not.toBeChecked();
    expect(screen.getByLabelText('Option B')).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Option A'));
    expect(onChange).toHaveBeenCalledWith(false);

    fireEvent.click(screen.getByLabelText('Increase text size'));
    expect(onFontSizeChange).toHaveBeenCalledWith(18);
  });

  it('omits the leading column when there is no leading content', () => {
    const { container } = render(
      <ParallelTextControls options={[]} fontSize={16} onFontSizeChange={() => {}} />
    );
    expect(container.querySelector('.parallel-text-leading-col')).toBeNull();
  });

  it('shows an option\'s sub-options only while it is checked and enabled', () => {
    const child = { id: 'opt-child', label: 'Child', checked: true, onChange: vi.fn() };
    const renderWith = (checked: boolean, disabled = false) =>
      render(
        <ParallelTextControls
          options={[{ id: 'opt-parent', label: 'Parent', checked, disabled, onChange: vi.fn(), children: [child] }]}
          fontSize={16}
          onFontSizeChange={() => {}}
        />
      );

    const checked = renderWith(true);
    expect(screen.getByLabelText('Child')).toBeChecked();
    expect(screen.getByLabelText('Child').closest('.parallel-text-suboptions')).not.toBeNull();
    fireEvent.click(screen.getByLabelText('Child'));
    expect(child.onChange).toHaveBeenCalledWith(false);
    checked.unmount();

    const unchecked = renderWith(false);
    expect(screen.queryByLabelText('Child')).toBeNull();
    unchecked.unmount();

    renderWith(true, true);
    expect(screen.queryByLabelText('Child')).toBeNull();
  });

  it('renders a short label beside the full one, keeping the full one as the accessible name', () => {
    render(
      <ParallelTextControls
        options={[
          { id: 'opt-romaji', label: 'Romaji', shortLabel: 'Rom', checked: false, onChange: () => {} },
          { id: 'opt-plain', label: 'Plain', checked: false, onChange: () => {} },
        ]}
        fontSize={16}
        onFontSizeChange={() => {}}
      />
    );

    const romaji = screen.getByRole('checkbox', { name: 'Romaji' });
    expect(romaji).toHaveAttribute('id', 'opt-romaji');
    expect(screen.getByText('Romaji')).toHaveClass('parallel-text-label-full');
    expect(screen.getByText('Rom')).toHaveClass('parallel-text-label-short');
    expect(screen.getByText('Rom')).toHaveAttribute('aria-hidden', 'true');

    const plain = screen.getByRole('checkbox', { name: 'Plain' });
    expect(plain).not.toHaveAttribute('aria-label');
    expect(screen.getByText('Plain')).not.toHaveClass('parallel-text-label-full');
  });

  it('puts layout options in their own group after the display options', () => {
    const { container } = render(
      <ParallelTextControls
        options={[{ id: 'opt-a', label: 'Option A', checked: true, onChange: () => {} }]}
        layoutOptions={[{ id: 'opt-layout', label: 'Layout', checked: false, onChange: () => {} }]}
        fontSize={16}
        onFontSizeChange={() => {}}
      />
    );
    const groups = container.querySelectorAll('.parallel-text-checkbox-group');
    expect(groups).toHaveLength(2);
    expect(groups[0]).toContainElement(screen.getByLabelText('Option A'));
    expect(groups[1]).toHaveClass('parallel-text-checkbox-group--layout');
    expect(groups[1]).toContainElement(screen.getByLabelText('Layout'));
  });

  it('has no layout group without layout options', () => {
    const { container } = render(<ParallelTextControls options={[]} fontSize={16} onFontSizeChange={() => {}} />);
    expect(container.querySelector('.parallel-text-checkbox-group--layout')).toBeNull();
  });
});

describe('ParallelTextView whole-column channels', () => {
  type Line = { a: string };
  const lines: Line[] = [{ a: 'one' }, { a: 'two' }];
  const channels: ParallelTextChannel<Line>[] = [
    { key: 'a', render: (line) => line.a },
    {
      key: 'block',
      render: (line) => (line.a === 'one' ? 'block for one' : null),
      renderColumn: () => <div className="whole-block">whole block</div>,
    },
  ];

  it('renders renderColumn once as its own column side by side', () => {
    const { container } = render(<ParallelTextView lines={lines} channels={channels} lineByLine={false} fontSize={16} />);
    const columns = container.querySelectorAll('.parallel-text-column');
    expect(columns).toHaveLength(2);
    expect(columns[0].querySelectorAll('.parallel-text-line')).toHaveLength(2);
    expect(columns[1]).toHaveClass('parallel-text-column--whole');
    expect(columns[1].querySelectorAll('.whole-block')).toHaveLength(1);
    expect(columns[1].querySelector('.parallel-text-line')).toBeNull();
  });

  it('uses render line by line, leaving out lines it returns null for', () => {
    const { container } = render(<ParallelTextView lines={lines} channels={channels} lineByLine fontSize={16} />);
    const groups = container.querySelectorAll('.parallel-text-group');
    expect(groups[0].querySelectorAll('.parallel-text-line')).toHaveLength(2);
    expect(groups[0].textContent).toBe('oneblock for one');
    expect(groups[1].querySelectorAll('.parallel-text-line')).toHaveLength(1);
    expect(container.querySelector('.whole-block')).toBeNull();
  });
});
