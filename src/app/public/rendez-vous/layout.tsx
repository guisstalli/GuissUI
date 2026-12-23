import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CoquePublique } from '@/components/public/coque-publique/coque-publique';

export const metadata: Metadata = {
  title: 'Prendre rendez-vous | Guiss',
  description:
    'Demandez un rendez-vous au Centre de Vision Madoune Robert Ndiaye, à Thiès.',
};

export default function RendezVousLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CoquePublique rubrique="rendez-vous">{children}</CoquePublique>;
}
