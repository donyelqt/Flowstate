'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Plus,
  Target,
  X,
} from 'lucide-react';

import { signOut } from '@/auth/client';

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

const primaryItems: NavItem[] = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/daily', label: 'Daily plan', icon: CalendarDays },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
];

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

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    }
  }, [open]);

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
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-topbar-inner">
          <Link className="brand app-brand" href="/overview" onClick={() => setOpen(false)}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 19 12 4l8 15" />
                <path d="M8 14h8" />
              </svg>
            </span>
            <span>Flowstate</span>
          </Link>

          <nav className="app-topbar-nav" aria-label="Main">
            <ul className="app-topbar-nav-list">
              {primaryItems.map(({ href, label }) => {
                const current = isCurrent(pathname, href);

                return (
                  <li key={href}>
                    <Link
                      className={current ? 'is-current' : ''}
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="app-topbar-actions">
            <Link
              className="btn-primary app-topbar-action"
              href="/goals/new"
              onClick={() => setOpen(false)}
            >
              New goal
            </Link>
            <Link
              className="btn-secondary app-topbar-action app-topbar-action-task"
              href="/tasks/new"
              onClick={() => setOpen(false)}
            >
              New task
            </Link>
            <div className="app-account">
              <span className="account-avatar" aria-hidden="true">
                {avatar}
              </span>
              <span className="account-copy">
                <span className="account-name">{userName}</span>
                <span className="account-email">{userEmail}</span>
              </span>
              <button
                className="app-signout"
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
              >
                {signingOut ? 'Signing out.' : 'Sign out'}
              </button>
            </div>
          </div>
        </div>
        {signOutError ? (
          <p className="app-topbar-error" role="alert">
            Could not sign out. Try again.
          </p>
        ) : null}
      </header>

      <aside
        className={open ? 'app-sidebar is-open' : 'app-sidebar'}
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
            <X aria-hidden="true" size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="sidebar-scroll">
          <nav aria-label="Main">
            <ul className="sidebar-nav">
              {primaryItems.map(({ href, label, icon: Icon }) => {
                const current = isCurrent(pathname, href);

                return (
                  <li key={href}>
                    <Link
                      className={current ? 'sidebar-link is-current' : 'sidebar-link'}
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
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
              <Plus aria-hidden="true" size={16} strokeWidth={1.75} />
              New goal
            </Link>
            <Link className="sidebar-action" href="/tasks/new" onClick={() => setOpen(false)}>
              <Plus aria-hidden="true" size={16} strokeWidth={1.75} />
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
      </aside>

      {open ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => closeMenu(true)}
        />
      ) : null}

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

        <main id="main" className="app-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
