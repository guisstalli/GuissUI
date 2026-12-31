'use client';

import { LIEN_JOURNEES } from '@/config/site-public';

import { usePublicEvent } from '../../api/get-public-event';

import { EtatChargement, LienRetour } from './etat-chargement';
import { FicheJournee } from './fiche-journee';

export function PageJournee({ slug }: { slug: string }) {
  const { data: journee, error, refetch } = usePublicEvent(slug);
  return (
    <div className="c page-retour">
      <LienRetour href={LIEN_JOURNEES} texte="Toutes les journées" />
      {journee ? (
        <FicheJournee journee={journee} />
      ) : (
        <EtatChargement erreur={error} onReessayer={() => void refetch()} />
      )}
    </div>
  );
}
