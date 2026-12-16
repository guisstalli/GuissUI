import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { pagesDevActives } from '@/lib/pages-dev';

export const metadata: Metadata = {
  title: 'Contrôle des composants',
  robots: { index: false, follow: false },
};

export default function ComposantsLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!pagesDevActives()) notFound();
  return children;
}
