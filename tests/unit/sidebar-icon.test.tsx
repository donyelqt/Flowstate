import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SidebarIcon, type SidebarIconName } from '@/components/SidebarIcon';

const iconNames: SidebarIconName[] = [
  'overview',
  'daily-plan',
  'goals',
  'tasks',
  'analytics',
  'settings',
  'plus',
  'close',
];

describe('SidebarIcon', () => {
  it.each(iconNames)('renders %s as a solid decorative SVG', (name) => {
    const { container } = render(<SidebarIcon name={name} />);
    const svg = container.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg).toHaveAttribute('width', '20');
    expect(svg).toHaveAttribute('height', '20');
    expect(svg?.childElementCount).toBeGreaterThan(0);
    expect(svg?.querySelector('[stroke]')).toBeNull();
    expect(svg?.getAttribute('class')).toBeNull();
  });

  it('gives every icon a unique drawing', () => {
    const drawings = iconNames.map((name) => {
      const { container, unmount } = render(<SidebarIcon name={name} />);
      const markup = container.querySelector('svg')?.innerHTML;
      unmount();
      return markup;
    });

    expect(new Set(drawings).size).toBe(iconNames.length);
  });

  it('supports custom rendered size and forwards SVG props', () => {
    const { container } = render(
      <SidebarIcon name="plus" size={16} className="custom-icon" data-testid="icon" />,
    );
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('height', '16');
    expect(svg).toHaveClass('custom-icon');
    expect(svg).toHaveAttribute('data-testid', 'icon');
  });
});
