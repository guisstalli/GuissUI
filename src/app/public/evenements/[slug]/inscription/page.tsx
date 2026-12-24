import type { Metadata } from 'next';

import { InscriptionJourneeClient } from './inscription-journee-client';

export const metadata: Metadata = {
  title: 'S’inscrire à une journée | Guiss',
  robots: { index: false },
};

export default function InscriptionPage({
  params,
}: {
  params: { slug: string };
}) {
  return <InscriptionJourneeClient slug={params.slug} />;
}
