'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Affiche } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';

import { usePublicEvent } from '../../api/get-public-event';
import type { EventPublic, InscriptionConfirmation } from '../../types/schemas';
import { afficheDe, etatJournee, lienInscription } from '../../utils/journee';

import { AvisFermeture } from './avis-fermeture';
import { EtatChargement, LienRetour } from './etat-chargement';
import { FormulaireInscription } from './formulaire-inscription';
import { InscriptionFaite } from './inscription-faite';
import { InscriptionJournee } from './inscription-journee';

interface PageInscriptionProps {
  slug: string;
  /** Régions du dossier conducteur, fournies par la page. */
  regions: readonly string[];
}

const formulaireOuvert = (journee: EventPublic) =>
  etatJournee(journee) === 'ouverte' && !lienInscription(journee).externe;

export function PageInscription({ slug, regions }: PageInscriptionProps) {
  const queryClient = useQueryClient();
  const { data: journee, error, refetch } = usePublicEvent(slug);
  const [confirmation, setConfirmation] =
    useState<InscriptionConfirmation | null>(null);

  const [autrePersonne, setAutrePersonne] = useState(false);

  // Une fois montré, le formulaire reste : une relecture en arrière-plan ne doit
  // pas effacer ce que la personne est en train d'écrire.
  const ouvert = journee !== undefined && formulaireOuvert(journee);
  const [enSaisie, setEnSaisie] = useState(false);
  if (ouvert && !confirmation && !enSaisie) setEnSaisie(true);

  const inscrit = (recu: InscriptionConfirmation) => {
    setConfirmation(recu);
    setEnSaisie(false);
    // Une place de moins : la fiche et la liste sont à relire.
    void queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
  };

  return (
    <div className="c page-retour">
      <LienRetour
        href={paths.events.publicDetail.getHref(slug)}
        texte="Retour à la journée"
      />
      {journee ? (
        <div className="colonnes pt-5" style={{ columnGap: 88 }}>
          <div style={{ flex: '0 1 380px', minWidth: 'min(100%, 300px)' }}>
            <Affiche {...afficheDe(journee)} />
          </div>
          <div className="min-w-0 max-w-[620px]" style={{ flex: '1 1 460px' }}>
            {confirmation ? (
              <InscriptionFaite
                journee={journee}
                confirmation={confirmation}
                onAutre={() => {
                  setAutrePersonne(true);
                  setConfirmation(null);
                }}
              />
            ) : enSaisie ? (
              <div className="grid gap-6">
                {ouvert ? null : <AvisFermeture journee={journee} />}
                <FormulaireInscription
                  journee={journee}
                  regions={regions}
                  autrePersonne={autrePersonne}
                  onInscrit={inscrit}
                />
              </div>
            ) : (
              <div className="grid gap-6">
                <h1 className="se titre-page">S’inscrire à la journée</h1>
                <InscriptionJournee journee={journee} />
              </div>
            )}
          </div>
        </div>
      ) : (
        <EtatChargement erreur={error} onReessayer={() => void refetch()} />
      )}
    </div>
  );
}
