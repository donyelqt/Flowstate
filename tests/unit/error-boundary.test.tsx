import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorBoundary } from '@/components/ErrorBoundary';

function Bomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('boom');
  }

  return <p>Recovered view</p>;
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children when there is no error', () => {
    render(
      <ErrorBoundary>
        <p>Safe view</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Safe view')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the fallback, logs the error, and resets on retry', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onReset = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <ErrorBoundary onReset={onReset}>
        <Bomb shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeVisible();
    expect(
      screen.getByText('This view could not load. Try again, or return to the overview.'),
    ).toBeVisible();
    expect(consoleError).toHaveBeenCalledWith(
      'Flowstate view error',
      expect.any(Error),
      expect.any(String),
    );

    rerender(
      <ErrorBoundary onReset={onReset}>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Recovered view')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows custom fallback copy and works without a reset callback', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();

    const { rerender } = render(
      <ErrorBoundary title="Chart unavailable." description="Reload analytics to try again.">
        <Bomb shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Chart unavailable.' })).toBeVisible();
    expect(screen.getByText('Reload analytics to try again.')).toBeVisible();

    rerender(
      <ErrorBoundary title="Chart unavailable." description="Reload analytics to try again.">
        <Bomb shouldThrow={false} />
      </ErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Recovered view')).toBeVisible();
  });
});
