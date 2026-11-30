/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react';
import { DisplaySettingsMenu } from './displaySettingsMenu';

const setup = (hidden = false) => {
  const onFurigana = vi.fn();
  const onFontSizeChange = vi.fn();
  const props = {
    options: [
      { id: 'show-furigana', label: 'Furigana', checked: true, onChange: onFurigana },
      { id: 'show-english', label: 'English', checked: false, onChange: vi.fn() },
    ],
    fontSize: 16,
    onFontSizeChange,
  };
  const utils = render(<DisplaySettingsMenu {...props} hidden={hidden} />);
  const rerender = (next: Partial<typeof props> & { hidden?: boolean }) =>
    utils.rerender(<DisplaySettingsMenu {...props} {...next} />);
  return { ...utils, rerender, onFurigana, onFontSizeChange };
};
const gear = () => screen.getByRole('button', { name: 'Display settings' });

describe('DisplaySettingsMenu', () => {
  it('starts closed and opens the settings from the gear', () => {
    setup();
    expect(gear()).toHaveAttribute('aria-expanded', 'false');
    expect(gear().querySelector('svg')).not.toBeNull();
    expect(screen.queryByLabelText('Furigana')).not.toBeInTheDocument();

    fireEvent.click(gear());
    expect(gear()).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('group', { name: 'Display settings' });
    expect(gear()).toHaveAttribute('aria-controls', panel.id);
    expect(screen.getByLabelText('Furigana')).toBeChecked();
    expect(screen.getByLabelText('English')).not.toBeChecked();
    expect(screen.getByLabelText('Increase text size')).toBeInTheDocument();
    expect(screen.getByText('16px')).toBeInTheDocument();
  });

  it('passes checkbox and text size changes through', () => {
    const { onFurigana, onFontSizeChange } = setup();
    fireEvent.click(gear());
    fireEvent.click(screen.getByLabelText('Furigana'));
    expect(onFurigana).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByLabelText('Increase text size'));
    expect(onFontSizeChange).toHaveBeenCalledWith(18);
    // Stays open while changing settings.
    expect(screen.getByRole('group', { name: 'Display settings' })).toBeInTheDocument();
  });

  it('closes with the gear, Escape (refocusing the gear) or a tap outside', () => {
    setup();
    fireEvent.click(gear());
    fireEvent.click(gear());
    expect(screen.queryByRole('group', { name: 'Display settings' })).not.toBeInTheDocument();

    fireEvent.click(gear());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Display settings' })).not.toBeInTheDocument();
    expect(gear()).toHaveFocus();

    fireEvent.click(gear());
    fireEvent.pointerDown(screen.getByLabelText('Furigana'));
    expect(screen.getByRole('group', { name: 'Display settings' })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('group', { name: 'Display settings' })).not.toBeInTheDocument();
  });

  it('closes when hidden', () => {
    const { rerender } = setup();
    fireEvent.click(gear());
    rerender({ hidden: true });
    expect(screen.queryByRole('group', { name: 'Display settings' })).not.toBeInTheDocument();
  });

  it('gives each menu its own checkbox ids', () => {
    const options = [{ id: 'show-furigana', label: 'Furigana', checked: true, onChange: vi.fn() }];
    render(
      <>
        <DisplaySettingsMenu options={options} fontSize={16} onFontSizeChange={vi.fn()} />
        <DisplaySettingsMenu options={options} fontSize={16} onFontSizeChange={vi.fn()} />
      </>,
    );
    screen.getAllByRole('button', { name: 'Display settings' }).forEach((b) => fireEvent.click(b));
    const boxes = screen.getAllByLabelText('Furigana');
    expect(boxes).toHaveLength(2);
    expect(boxes[0].id).not.toBe(boxes[1].id);
  });
});
