'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { AuthControls } from '@/components/auth/AuthControls';
import { useSession } from '@/auth/client';

const links = [
  { href: '/overview', label: 'Overview' },
  { href: '/goals', label: 'Goals' },
  { href: '/tasks', label: 'Tasks' },
  { href: '/focus', label: 'Focus' },
  { href: '/analytics', label: 'Analytics' },
] as const;

function isCurrent(pathname: string, href: string) {
  if (href === '/') {
    return pathname === '/';
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Nav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isLanding = pathname === '/';
  const hasMenuContent = !isLanding || Boolean(session);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 60rem)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };

    query.addEventListener('change', onChange);

    return () => {
      query.removeEventListener('change', onChange);
    };
  }, []);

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

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (target instanceof Node && !headerRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
  };

  return (
    <header className="topbar" ref={headerRef}>
      <div className="container topbar-inner">
        <Link className="brand" href="/" onClick={closeMenu}>
          Flowstate
        </Link>
        {hasMenuContent ? (
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X aria-hidden="true" size={18} strokeWidth={1.75} />
            ) : (
              <Menu aria-hidden="true" size={18} strokeWidth={1.75} />
            )}
            <span>{open ? 'Close' : 'Menu'}</span>
          </button>
        ) : null}
        {hasMenuContent ? (
          <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Primary">
            {!isLanding && (
              <ul className="nav-list">
                {links.map(({ href, label }) => {
                  const current = isCurrent(pathname, href);

                  return (
                    <li key={href}>
                      <Link
                        className="nav-link"
                        href={href}
                        aria-current={current ? 'page' : undefined}
                        onClick={closeMenu}
                      >
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {!isLanding || Boolean(session) ? <AuthControls onNavigate={closeMenu} /> : null}
          </nav>
        ) : null}
      </div>
    </header>
  );
}
