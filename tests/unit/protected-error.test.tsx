import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ProtectedError from '@/app/(protected)/error';

describe('ProtectedError', () => {
  it('shows a recoverable error state with retry and overview links', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(<ProtectedError error={new Error('route failed')} reset={reset} />);

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeVisible();
    expect(
      screen.getByText('This view could not load. Try again, or return to the overview.'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to overview' })).toHaveAttribute(
      'href',
      '/overview',
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
