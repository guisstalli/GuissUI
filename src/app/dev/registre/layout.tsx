import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Socle Registre',
  robots: { index: false, follow: false },
};

export default function RegistreLayout({ children }: { children: ReactNode }) {
  return children;
}
