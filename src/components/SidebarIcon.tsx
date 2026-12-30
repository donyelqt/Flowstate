import type { ReactNode, SVGProps } from 'react';

export type SidebarIconName =
  | 'overview'
  | 'daily-plan'
  | 'focus'
  | 'goals'
  | 'tasks'
  | 'analytics'
  | 'settings'
  | 'plus'
  | 'close';

type SidebarIconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  name: SidebarIconName;
  size?: number;
};

const icons: Record<SidebarIconName, ReactNode> = {
  overview: (
    <>
      <rect x="2.6" y="2.6" width="8.6" height="11.6" rx="2.4" />
      <rect x="13.6" y="2.6" width="7.8" height="7.8" rx="2.2" />
      <rect x="2.6" y="16.6" width="8.6" height="4.8" rx="2.2" />
      <rect x="13.6" y="12.8" width="7.8" height="8.6" rx="2.4" />
    </>
  ),
  'daily-plan': (
    <>
      <rect x="7.2" y="2.2" width="2.5" height="5" rx="1.25" />
      <rect x="14.3" y="2.2" width="2.5" height="5" rx="1.25" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.2 4.6h11.6A3.4 3.4 0 0 1 21.2 8v9.8a3.4 3.4 0 0 1-3.4 3.4H6.2a3.4 3.4 0 0 1-3.4-3.4V8a3.4 3.4 0 0 1 3.4-3.4Zm1.1 7.8a1.5 1.5 0 0 1 1.5-1.5h6.4a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H8.8a1.5 1.5 0 0 1-1.5-1.5v-3Z"
      />
    </>
  ),
  focus: (
    <>
      <rect x="9" y="1.8" width="6" height="3" rx="1.5" />
      <rect x="17.3" y="5.8" width="4.4" height="2.8" rx="1.4" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 5.4a8.4 8.4 0 1 1 0 16.8 8.4 8.4 0 0 1 0-16.8Zm.95 3.6h-1.9v5.65l4.55 2.7.95-1.6-3.6-2.14V9Z"
      />
    </>
  ),
  goals: (
    <>
      <rect x="5" y="2.2" width="2.6" height="16.4" rx="1.3" />
      <path d="M7.2 3.4h11.4a1.2 1.2 0 0 1 1.1 1.7l-2.3 3.3 2.3 3.3a1.2 1.2 0 0 1-1.1 1.7H7.2Z" />
      <rect x="2.6" y="18.4" width="18.8" height="2.8" rx="1.4" />
    </>
  ),
  tasks: (
    <>
      <rect x="8.2" y="2.4" width="13.2" height="4.4" rx="2.2" />
      <rect x="17" y="6" width="4.4" height="11.8" rx="2.2" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.2 5.8h8.2a3.6 3.6 0 0 1 3.6 3.6v8.2a3.6 3.6 0 0 1-3.6 3.6H6.2a3.6 3.6 0 0 1-3.6-3.6V9.4a3.6 3.6 0 0 1 3.6-3.6ZM13.9 9.4 15.8 11.3 9.8 17.3 4.8 12.3 6.7 10.4 9.8 13.5Z"
      />
    </>
  ),
  analytics: (
    <>
      <rect x="2.6" y="12" width="5" height="9.4" rx="2.5" />
      <rect x="9.5" y="7.6" width="5" height="13.8" rx="2.5" />
      <rect x="16.4" y="2.6" width="5" height="18.8" rx="2.5" />
    </>
  ),
  settings: (
    <>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 5.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm0 4.1a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z"
      />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" transform="rotate(60 12 12)" />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" transform="rotate(120 12 12)" />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" transform="rotate(180 12 12)" />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" transform="rotate(240 12 12)" />
      <rect x="9.8" y="1.9" width="4.4" height="5.6" rx="1.8" transform="rotate(300 12 12)" />
    </>
  ),
  plus: (
    <>
      <rect x="10.8" y="3.2" width="2.4" height="17.6" rx="1.2" />
      <rect x="3.2" y="10.8" width="17.6" height="2.4" rx="1.2" />
    </>
  ),
  close: (
    <>
      <rect
        x="10.8"
        y="3"
        width="2.4"
        height="18"
        rx="1.2"
        transform="rotate(45 12 12)"
      />
      <rect
        x="10.8"
        y="3"
        width="2.4"
        height="18"
        rx="1.2"
        transform="rotate(-45 12 12)"
      />
    </>
  ),
};

export function SidebarIcon({ name, size = 20, ...props }: SidebarIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
    >
      {icons[name]}
    </svg>
  );
}
