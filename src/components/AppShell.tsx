'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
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

type AppShellProps = {
  children: ReactNode;
  userName: string;
  userEmail: string;
};

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, userName, userEmail }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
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
        setCommandOpen((value) => !value);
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
  }, [commandOpen]);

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
    <div className={railCollapsed ? 'app-shell is-collapsed' : 'app-shell'}>
      <aside
        className={['app-sidebar', open ? 'is-open' : '', railCollapsed ? 'is-collapsed' : '']
          .filter(Boolean)
          .join(' ')}
        id="app-sidebar"
        aria-label="Workspace navigation"
      >
        <div className="sidebar-brand">
          <Link className="brand" href="/overview" onClick={() => setOpen(false)}>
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

        <div className="sidebar-scroll">
          <nav aria-label="Main">
            <ul className="sidebar-nav">
              {primaryItems.map(({ href, label, icon }) => {
                const current = isCurrent(pathname, href);

                return (
                  <li key={href}>
                    <Link
                      className={current ? 'sidebar-link is-current' : 'sidebar-link'}
                      href={href}
                      aria-current={current ? 'page' : undefined}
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
            <Link className="sidebar-action" href="/goals/new" onClick={() => setOpen(false)}>
              <SidebarIcon name="plus" size={16} />
              New goal
            </Link>
            <Link className="sidebar-action" href="/tasks/new" onClick={() => setOpen(false)}>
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

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />

      <div className="app-content">
        <div className="app-mobile-bar">
          <Link className="mobile-brand" href="/overview">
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
            {children}
          </main>
        </ToastProvider>
      </div>
    </div>
  );
}
