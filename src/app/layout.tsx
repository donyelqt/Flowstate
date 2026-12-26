import type { Metadata } from 'next';
import localFont from 'next/font/local';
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

const hostGrotesk = localFont({
  src: './fonts/host-grotesk-latin-variable.woff2',
  weight: '300 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-host-grotesk',
});

const atkinsonMono = localFont({
  src: './fonts/atkinson-hyperlegible-mono-latin-variable.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-atkinson-mono',
  adjustFontFallback: false,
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

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${ibmPlexMono.variable} ${hostGrotesk.variable} ${atkinsonMono.variable} ${instrumentSerif.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
