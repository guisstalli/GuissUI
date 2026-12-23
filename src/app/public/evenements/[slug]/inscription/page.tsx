import type { Metadata } from 'next';

import { REGIONS } from '@/features/drivers/types/schemas';
import { PageInscription } from '@/features/events/components/public/page-inscription';

export const metadata: Metadata = {
  title: 'S’inscrire à une journée | Guiss',
  robots: { index: false },
};

export default function InscriptionPage({
  params,
}: {
  params: { slug: string };
}) {
  return <PageInscription slug={params.slug} regions={REGIONS} />;
}
