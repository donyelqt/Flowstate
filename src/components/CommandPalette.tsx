'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { SidebarIcon, type SidebarIconName } from '@/components/SidebarIcon';

type Command = {
  href: string;
  label: string;
  icon: SidebarIconName;
  keywords: string;
};

const commands: Command[] = [
  { href: '/overview', label: 'Overview', icon: 'overview', keywords: 'home dashboard' },
  { href: '/daily', label: 'Daily plan', icon: 'daily-plan', keywords: 'today schedule' },
  { href: '/focus', label: 'Focus', icon: 'focus', keywords: 'timer session deep work' },
  { href: '/goals', label: 'Goals', icon: 'goals', keywords: 'milestones outcomes' },
  { href: '/tasks', label: 'Tasks', icon: 'tasks', keywords: 'to do checklist' },
  { href: '/analytics', label: 'Analytics', icon: 'analytics', keywords: 'trends completion' },
  { href: '/settings', label: 'Settings', icon: 'settings', keywords: 'preferences theme' },
  { href: '/goals/new', label: 'New goal', icon: 'plus', keywords: 'create add' },
  { href: '/tasks/new', label: 'New task', icon: 'plus', keywords: 'create add todo' },
];

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    returnFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);

    return () => {
      window.clearTimeout(timer);
      returnFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const normalized = query.trim().toLowerCase();
  const filtered = commands.filter((command) => {
    if (!normalized) {
      return true;
    }

    return (
      command.label.toLowerCase().includes(normalized) ||
      command.keywords.includes(normalized)
    );
  });

  const select = (href: string) => {
    router.push(href);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filtered[activeIndex] ?? filtered[0];
      if (target) {
        select(target.href);
      }
    } else if (event.key === 'Tab') {
      event.preventDefault();
    }
  };

  return (
    <div
      className="command-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <input
          ref={inputRef}
          className="command-input"
          type="text"
          role="combobox"
          aria-label="Search commands"
          aria-expanded="true"
          aria-controls="command-list"
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Type a command or search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <ul className="command-list" id="command-list" role="listbox">
          {filtered.map((command, index) => (
            <li
              key={command.href}
              role="option"
              aria-selected={index === activeIndex}
              className={index === activeIndex ? 'command-item is-active' : 'command-item'}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(command.href)}
            >
              <SidebarIcon name={command.icon} size={16} />
              <span>{command.label}</span>
            </li>
          ))}
        </ul>
        {filtered.length === 0 ? (
          <p className="command-empty">No commands match “{query}”.</p>
        ) : null}
      </div>
    </div>
  );
}
