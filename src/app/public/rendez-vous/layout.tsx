import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CoquePublique } from '@/components/public/coque-publique/coque-publique';
import { couleurDuSite } from '@/lib/couleur-du-site';

export const metadata: Metadata = {
  title: 'Prendre rendez-vous | Guiss',
  description:
    'Demandez un rendez-vous au Centre de Vision Madoune Robert Ndiaye, à Thiès.',
};

export default async function RendezVousLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CoquePublique rubrique="rendez-vous" couleur={await couleurDuSite()}>
      {children}
    </CoquePublique>
  );
}
