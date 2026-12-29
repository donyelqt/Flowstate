'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'flowstate-theme';
const TEXTURE_KEY = 'flowstate-bg-texture';

type Theme = 'light' | 'dark';
type TextureMode = 'textured' | 'plain';

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function readStoredTextureMode(): TextureMode {
  if (typeof window === 'undefined') {
    return 'textured';
  }

  return window.localStorage.getItem(TEXTURE_KEY) === 'plain' ? 'plain' : 'textured';
}

export function ThemePreference() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [textureMode, setTextureMode] = useState<TextureMode | null>(null);

  useEffect(() => {
    setTheme(readStoredTheme());
  }, []);

  useEffect(() => {
    setTextureMode(readStoredTextureMode());
  }, []);

  useEffect(() => {
    if (theme === null) {
      return;
    }

    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (textureMode === null) {
      return;
    }

    document.documentElement.dataset.bg = textureMode;
    window.localStorage.setItem(TEXTURE_KEY, textureMode);
  }, [textureMode]);

  return (
    <div className="theme-preference">
      <p>Theme choice is saved on this device.</p>
      <div className="theme-toggle" role="group" aria-label="Color theme">
        <button
          type="button"
          aria-pressed={theme === 'light'}
          onClick={() => setTheme('light')}
        >
          Light
        </button>
        <button
          type="button"
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme('dark')}
        >
          Dark
        </button>
      </div>
      <p>Background texture choice is saved on this device.</p>
      <div className="theme-toggle" role="group" aria-label="Background texture">
        <button
          type="button"
          aria-pressed={textureMode === 'textured'}
          onClick={() => setTextureMode('textured')}
        >
          Textured
        </button>
        <button
          type="button"
          aria-pressed={textureMode === 'plain'}
          onClick={() => setTextureMode('plain')}
        >
          Plain
        </button>
      </div>
    </div>
  );
}
