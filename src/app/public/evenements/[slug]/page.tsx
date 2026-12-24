import type { Metadata } from 'next';

import {
  getPublicEventServeur,
  imageDePartage,
} from '@/features/events/api/get-public-event-serveur';
import { PageJournee } from '@/features/events/components/public/page-journee';
import { lieuComplet, quand } from '@/features/events/utils/journee';

interface JourneePageProps {
  params: { slug: string };
}

/** Titre, date, lieu et affiche dans l'aperçu d'un lien partagé. */
export async function generateMetadata({
  params,
}: JourneePageProps): Promise<Metadata> {
  const journee = await getPublicEventServeur(params.slug);
  if (!journee) return {};
  const description = `${quand(journee)}. ${lieuComplet(journee)}.`;
  const { affiche } = journee;
  return {
    title: `${journee.titre} | Guiss`,
    description,
    openGraph: {
      title: journee.titre,
      description,
      locale: 'fr_FR',
      type: 'website',
      images: affiche
        ? [{ url: imageDePartage(affiche.url_1600), alt: affiche.alt }]
        : [],
    },
    twitter: { card: affiche ? 'summary_large_image' : 'summary' },
  };
}

export default function JourneePage({ params }: JourneePageProps) {
  return <PageJournee slug={params.slug} />;
}
