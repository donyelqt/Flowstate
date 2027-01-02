'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { signOut } from '@/auth/client';
import { CommandPalette } from '@/components/CommandPalette';
import { SidebarIcon, type SidebarIconName } from '@/components/SidebarIcon';
import { ToastProvider } from '@/components/Toaster';

type NavItem = {
  href: string;
  label: string;
  icon: SidebarIconName;
};

const primaryItems: NavItem[] = [
  { href: '/overview', label: 'Overview', icon: 'overview' },
  { href: '/daily', label: 'Daily plan', icon: 'daily-plan' },
  { href: '/focus', label: 'Focus', icon: 'focus' },
  { href: '/goals', label: 'Goals', icon: 'goals' },
  { href: '/tasks', label: 'Tasks', icon: 'tasks' },
  { href: '/analytics', label: 'Analytics', icon: 'analytics' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
];

const SIDEBAR_COLLAPSED_KEY = 'flowstate-sidebar-collapsed';
const FOCUS_LOCK_EVENT = 'flowstate:focus-lock';

type AppShellProps = {
  children: ReactNode;
  userName: string;
  userEmail: string;
  focusLocked?: boolean;
};

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, userName, userEmail, focusLocked = false }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(focusLocked);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(true);

  const railCollapsed = collapsed && desktop;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    setLocked(focusLocked);
  }, [focusLocked]);

  useEffect(() => {
    const onFocusLock = (event: Event) => {
      if (!(event instanceof CustomEvent)) {
        return;
      }

      const detail: unknown = event.detail;

      if (typeof detail !== 'object' || detail === null || !('active' in detail)) {
        return;
      }

      const active = (detail as { active?: unknown }).active;

      if (typeof active === 'boolean') {
        setLocked(active);
      }
    };

    window.addEventListener(FOCUS_LOCK_EVENT, onFocusLock);

    return () => {
      window.removeEventListener(FOCUS_LOCK_EVENT, onFocusLock);
    };
  }, []);

  useEffect(() => {
    if (locked && pathname !== '/focus') {
      router.replace('/focus');
    }
  }, [locked, pathname, router]);

  useEffect(() => {
    if (locked) {
      setCommandOpen(false);
    }
  }, [locked]);

  useEffect(() => {
    if (!locked) {
      return;
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;

      if (!(target instanceof HTMLAnchorElement)) {
        return;
      }

      const url = new URL(target.href, window.location.href);

      if (url.origin !== window.location.origin) {
        return;
      }

      if (url.pathname === '/focus' || url.pathname.startsWith('/focus/')) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (pathname !== '/focus') {
        router.replace('/focus');
      }
    };

    document.addEventListener('click', onClick, true);

    return () => {
      document.removeEventListener('click', onClick, true);
    };
  }, [locked, pathname, router]);

  useEffect(() => {
    const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);

    if (stored === 'true') {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 68rem)');
    const update = () => setDesktop(query.matches);

    update();
    query.addEventListener('change', update);

    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();

        if (!locked) {
          setCommandOpen((value) => !value);
        }

        return;
      }

      if (event.key === 'Escape' && commandOpen) {
        setCommandOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [commandOpen, locked]);

  useEffect(() => {
    if (commandOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [commandOpen]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };

    const onResize = () => {
      if (window.matchMedia('(min-width: 68rem)').matches) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.body.style.overflow = '';
    };
  }, [open]);

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);

    if (restoreFocus) {
      toggleRef.current?.focus();
    }
  };

  const toggleRail = () => {
    setCollapsed((value) => {
      const next = !value;
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    setSignOutError(false);

    try {
      const { error } = await signOut();

      if (error) {
        setSignOutError(true);
        setSigningOut(false);
        return;
      }

      setSigningOut(false);
      window.location.assign('/sign-in');
    } catch {
      setSignOutError(true);
      setSigningOut(false);
    }
  };

  const avatar = userName
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={['app-shell', railCollapsed ? 'is-collapsed' : '', locked ? 'is-focus-locked' : '']
        .filter(Boolean)
        .join(' ')}
    >
      <aside
        className={['app-sidebar', open ? 'is-open' : '', railCollapsed ? 'is-collapsed' : '']
          .filter(Boolean)
          .join(' ')}
        id="app-sidebar"
        aria-label="Workspace navigation"
      >
        <div className="sidebar-brand">
          <Link
            className="brand"
            href="/overview"
            aria-disabled={locked || undefined}
            tabIndex={locked ? -1 : undefined}
            onClick={() => setOpen(false)}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 19 12 4l8 15" />
                <path d="M8 14h8" />
              </svg>
            </span>
            <span>Flowstate</span>
          </Link>
          <button
            ref={closeRef}
            className="sidebar-close"
            type="button"
            aria-label="Close menu"
            onClick={() => closeMenu(true)}
          >
            <SidebarIcon name="close" size={18} />
          </button>
        </div>

        {locked ? (
          <div className="sidebar-lock" role="status">
            <span className="sidebar-lock-title">Focus session running</span>
            <span className="sidebar-lock-copy">Stop the timer on Focus to unlock navigation.</span>
          </div>
        ) : null}

        <div className="sidebar-scroll">
          <nav aria-label="Main">
            <ul className="sidebar-nav">
              {primaryItems.map(({ href, label, icon }) => {
                const current = isCurrent(pathname, href);
                const blocked = locked && href !== '/focus';

                return (
                  <li key={href}>
                    <Link
                      className={current ? 'sidebar-link is-current' : 'sidebar-link'}
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      aria-disabled={blocked || undefined}
                      tabIndex={blocked ? -1 : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <SidebarIcon name={icon} size={18} />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="sidebar-actions">
            <p className="sidebar-heading">New</p>
            <Link
              className="sidebar-action"
              href="/goals/new"
              aria-disabled={locked || undefined}
              tabIndex={locked ? -1 : undefined}
              onClick={() => setOpen(false)}
            >
              <SidebarIcon name="plus" size={16} />
              New goal
            </Link>
            <Link
              className="sidebar-action"
              href="/tasks/new"
              aria-disabled={locked || undefined}
              tabIndex={locked ? -1 : undefined}
              onClick={() => setOpen(false)}
            >
              <SidebarIcon name="plus" size={16} />
              New task
            </Link>
          </div>
        </div>

        <div className="sidebar-account">
          <div className="account-person">
            <span className="account-avatar" aria-hidden="true">
              {avatar}
            </span>
            <span className="account-copy">
              <span className="account-name">{userName}</span>
              <span className="account-email">{userEmail}</span>
            </span>
          </div>
          <button
            className="sidebar-signout"
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
          >
            {signingOut ? 'Signing out.' : 'Sign out'}
          </button>
          {signOutError ? (
            <p className="sidebar-error" role="alert">
              Could not sign out. Try again.
            </p>
          ) : null}
        </div>

        <button
          type="button"
          className="sidebar-collapse"
          aria-label={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!railCollapsed}
          aria-controls="app-sidebar"
          title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={toggleRail}
        >
          <span aria-hidden="true">{railCollapsed ? '>' : '<'}</span>
        </button>
      </aside>

      {open ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => closeMenu(true)}
        />
      ) : null}

      <CommandPalette open={commandOpen && !locked} onClose={() => setCommandOpen(false)} />

      <div className="app-content">
        <div className="app-mobile-bar">
          <Link
            className="mobile-brand"
            href="/overview"
            aria-disabled={locked || undefined}
            tabIndex={locked ? -1 : undefined}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 19 12 4l8 15" />
                <path d="M8 14h8" />
              </svg>
            </span>
            <span>Flowstate</span>
          </Link>
          <button
            ref={toggleRef}
            className="menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="app-sidebar"
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
        </div>

        <ToastProvider>
          <main id="main" className="app-main" tabIndex={-1}>
            {locked && pathname !== '/focus' ? (
              <div className="page" role="status">
                <p className="page-lede">Focus mode is active. Returning to your timer.</p>
              </div>
            ) : (
              children
            )}
          </main>
        </ToastProvider>
      </div>
    </div>
  );
}
