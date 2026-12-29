import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { ThemePreference } from '@/components/ThemePreference';

describe('ThemePreference', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-bg-texture');
  });

  it('restores stored theme and texture preference and persists toggles', async () => {
    window.localStorage.setItem('flowstate-theme', 'dark');
    window.localStorage.setItem('flowstate-bg-texture', 'plain');
    const user = userEvent.setup();

    render(<ThemePreference />);

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
    await waitFor(() => {
      expect(document.documentElement.dataset.bgTexture).toBe('plain');
    });

    expect(window.localStorage.getItem('flowstate-theme')).toBe('dark');
    expect(window.localStorage.getItem('flowstate-bg-texture')).toBe('plain');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Plain' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Light' }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('flowstate-theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Textured' }));

    expect(document.documentElement.dataset.bgTexture).toBe('textured');
    expect(window.localStorage.getItem('flowstate-bg-texture')).toBe('textured');
    expect(screen.getByRole('button', { name: 'Textured' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
