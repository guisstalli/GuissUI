import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CoquePublique } from '@/components/public/coque-publique/coque-publique';
import { clientEnv } from '@/config/env';

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.APP_URL),
  title: 'Journées de dépistage | Guiss',
  description:
    'Les prochaines journées de dépistage de la vue du Centre de Vision Madoune Robert Ndiaye.',
};

export default function JourneesLayout({ children }: { children: ReactNode }) {
  return <CoquePublique rubrique="journees">{children}</CoquePublique>;
}
