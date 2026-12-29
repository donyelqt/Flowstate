import type { Metadata } from 'next';
import { Archivo, IBM_Plex_Mono, Instrument_Serif } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  weight: 'variable',
  display: 'swap',
  variable: '--font-archivo',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-instrument-serif',
});

export const metadata: Metadata = {
  title: 'Flowstate',
  description: 'Personal execution system for goals, milestones, tasks, and daily plans.',
};

const preferenceBootstrap = `(function(){try{var root=document.documentElement;var theme=window.localStorage.getItem('flowstate-theme');if(theme==='light'||theme==='dark'){root.dataset.theme=theme}var bg=window.localStorage.getItem('flowstate-bg-texture');if(bg==='textured'||bg==='plain'){root.dataset.bg=bg}}catch(error){}})();`;

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${ibmPlexMono.variable} ${instrumentSerif.variable}`}
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: preferenceBootstrap }} />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
