import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider, useToast } from '@/components/Toaster';

type Tone = 'success' | 'error';

function Probe({ message, tone }: { message: string; tone?: Tone }) {
  const { toast } = useToast();

  return (
    <button type="button" onClick={() => toast(message, tone)}>
      trigger
    </button>
  );
}

function renderToast(props: { message: string; tone?: Tone }) {
  return render(
    <ToastProvider>
      <Probe {...props} />
    </ToastProvider>,
  );
}

describe('Toaster', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a success toast and removes it when dismissed', async () => {
    const user = userEvent.setup();
    renderToast({ message: 'Task completed.' });

    await user.click(screen.getByRole('button', { name: 'trigger' }));

    const toast = await screen.findByRole('status');
    expect(toast).toHaveTextContent('Task completed.');

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('exposes errors to assistive technology as alerts', async () => {
    const user = userEvent.setup();
    renderToast({ message: 'Could not update task. Try again.', tone: 'error' });

    await user.click(screen.getByRole('button', { name: 'trigger' }));

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveClass('toast-error');
    expect(toast).toHaveTextContent('Could not update task. Try again.');
  });

  it('auto-dismisses after four seconds', async () => {
    vi.useFakeTimers();

    renderToast({ message: 'Task completed.' });

    fireEvent.click(screen.getByRole('button', { name: 'trigger' }));
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(screen.queryByRole('status')).toBeNull();
  });
});