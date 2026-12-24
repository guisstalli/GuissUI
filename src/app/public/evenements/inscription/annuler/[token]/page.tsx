import type { Metadata } from 'next';

import { AnnulerInscription } from '@/features/events/components/public/annuler-inscription';

// Page à jeton : ne jamais l'indexer ni la suivre.
export const metadata: Metadata = {
  title: 'Annuler une inscription | Guiss',
  robots: { index: false, follow: false, nocache: true },
};

export default function AnnulerInscriptionPage({
  params,
}: {
  params: { token: string };
}) {
  return <AnnulerInscription token={params.token} />;
}
