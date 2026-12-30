import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { SOLEIL_INIT_SCRIPT } from '@/stores/soleil-script';

import { AppProvider } from './provider';

import '@/styles/globals.css';
import '@/styles/site-public.css';

const geist = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Guiss',
  description: 'Administration platform for Guistalli',
};

/**
 * Rendu à la demande : les pages d'une application derrière une session ne
 * doivent pas être figées au build ni gardées par un cache partagé.
 */
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={cn('font-sans', geist.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SOLEIL_INIT_SCRIPT }} />
      </head>
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
