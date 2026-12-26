import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import Nav from '@/components/Nav';

import './globals.css';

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

export const metadata: Metadata = {
  title: 'Flowstate',
  description: 'Personal execution system for goals, milestones, tasks, and daily plans.',
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={`${hostGrotesk.variable} ${atkinsonMono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="shell">
          <Nav />
          <main id="main" className="shell-main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
