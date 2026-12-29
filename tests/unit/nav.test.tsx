import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { usePathnameMock, authPropsMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(),
  authPropsMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
}));

vi.mock('@/auth/client', () => ({
  useSession: () => ({ data: null }),
}));

vi.mock('@/components/auth/AuthControls', () => ({
  AuthControls: (props: { onNavigate?: () => void }) => {
    authPropsMock(props);
    return (
      <button type="button" onClick={props.onNavigate}>
        Auth action
      </button>
    );
  },
}));

import Nav from '@/components/Nav';

type Listener = (event: MediaQueryListEvent) => void;

function installMatchMedia(matches = false) {
  let listener: Listener | null = null;

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches,
      addEventListener: vi.fn((_event: string, callback: Listener) => {
        listener = callback;
      }),
      removeEventListener: vi.fn(),
    })),
  });

  return {
    triggerChange: (next: boolean) => {
      listener?.({ matches: next } as MediaQueryListEvent);
    },
  };
}

describe('Nav', () => {
  beforeEach(() => {
    usePathnameMock.mockReset();
    usePathnameMock.mockReturnValue('/goals');
    authPropsMock.mockClear();
    installMatchMedia();
  });

  it('renders primary links and marks the active route', () => {
    render(<Nav />);

    expect(screen.getByRole('link', { name: 'Flowstate' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/overview');
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/goals');
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('href', '/tasks');
    expect(screen.getByRole('link', { name: 'Analytics' })).toHaveAttribute('href', '/analytics');
    expect(screen.getByRole('link', { name: 'Tasks' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Auth action' })).toBeVisible();
    expect(authPropsMock).toHaveBeenCalledWith(expect.objectContaining({ onNavigate: expect.any(Function) }));
  });

  it('hides section links and guest auth controls on the landing route', () => {
    usePathnameMock.mockReturnValue('/');

    render(<Nav />);

    expect(screen.getByRole('link', { name: 'Flowstate' })).toHaveAttribute('href', '/');
    for (const label of ['Overview', 'Goals', 'Tasks', 'Analytics']) {
      expect(screen.queryByRole('link', { name: label })).toBeNull();
    }
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Create account' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Auth action' })).toBeNull();
  });

  it('hides the menu toggle and navigation on the landing route for a guest', () => {
    usePathnameMock.mockReturnValue('/');

    render(<Nav />);

    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull();
  });

  it('marks nested goal routes as current', () => {
    usePathnameMock.mockReturnValue('/goals/123');
    render(<Nav />);

    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page');
  });

  it('toggles the mobile menu and closes it after auth navigation or Escape', async () => {
    const user = userEvent.setup();
    render(<Nav />);

    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('navigation', { name: 'Primary' })).not.toHaveClass('is-open');

    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveClass('is-open');

    await user.click(screen.getByRole('button', { name: 'Auth action' }));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
    });
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('closes the mobile menu on outside pointer down and desktop breakpoint changes', async () => {
    const user = userEvent.setup();
    const media = installMatchMedia();
    render(<Nav />);

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeVisible();

    await user.click(document.body);
    expect(screen.getByRole('button', { name: 'Menu' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    media.triggerChange(true);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Menu' })).toBeVisible();
    });
  });

  it('closes the mobile menu when the route changes', async () => {
    const user = userEvent.setup();
    usePathnameMock.mockReturnValue('/tasks');
    const { rerender } = render(<Nav />);

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeVisible();

    usePathnameMock.mockReturnValue('/analytics');
    rerender(<Nav />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Menu' })).toBeVisible();
    });
  });
});
