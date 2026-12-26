import type { Metadata } from 'next';
import { Atkinson_Hyperlegible_Mono, Host_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';

import Nav from '@/components/Nav';

import './globals.css';

const hostGrotesk = Host_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-host-grotesk',
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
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
