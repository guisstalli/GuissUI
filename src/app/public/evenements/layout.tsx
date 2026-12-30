import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CoquePublique } from '@/components/public/coque-publique/coque-publique';
import { clientEnv } from '@/config/env';
import { couleurDuSite } from '@/lib/couleur-du-site';

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.APP_URL),
  title: 'Journées de dépistage | Guiss',
  description:
    'Les prochaines journées de dépistage de la vue du Centre de Vision Madoune Robert Ndiaye.',
};

export default async function JourneesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CoquePublique rubrique="journees" couleur={await couleurDuSite()}>
      {children}
    </CoquePublique>
  );
}
