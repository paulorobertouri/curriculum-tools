import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AtsCheckPanel } from '@/common/AtsCheckPanel';
import { PromptPreviewModal } from '@/common/PromptPreviewModal';
import { RubricEditor } from '@/common/RubricEditor';
import { ThemeToggle } from '@/common/ThemeToggle';
import { DEFAULT_SCORING_RUBRIC } from '@/common/scoringRubric';

describe('New UI Components', () => {
  it('renders AtsCheckPanel when CV text is non-empty', () => {
    const { rerender } = render(<AtsCheckPanel cvText='   ' />);
    expect(screen.queryByText(/ATS Readiness/i)).toBeNull();

    rerender(
      <AtsCheckPanel cvText='Experience\n- Improved speed by 40% across 3 teams.' />,
    );
    expect(screen.getByText(/Instant ATS Readiness Check/i)).toBeVisible();
  });

  it('opens RubricEditor and applies presets', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<RubricEditor value={DEFAULT_SCORING_RUBRIC} onChange={onChange} />);

    await user.click(
      screen.getByRole('button', { name: /Custom scoring rubric/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Leadership' }));

    expect(onChange).toHaveBeenCalledWith({
      skills: 25,
      experience: 35,
      leadership: 30,
      education: 10,
    });
  });

  it('shows redaction count in PromptPreviewModal and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <PromptPreviewModal
        prompt='Contact [REDACTED_EMAIL] and [REDACTED_PHONE]'
        redactionEnabled
        onClose={onClose}
      />,
    );

    expect(screen.getByText('2 redaction(s) applied')).toBeVisible();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('toggles dark and light mode via ThemeToggle', async () => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    const user = userEvent.setup();

    render(<ThemeToggle />);

    await user.click(
      screen.getByRole('button', { name: /Switch to dark mode/i }),
    );
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(
      screen.getByRole('button', { name: /Switch to light mode/i }),
    );
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
