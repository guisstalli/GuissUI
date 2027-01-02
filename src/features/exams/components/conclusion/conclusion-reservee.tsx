'use client';

import { FileText, Lock } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';

import type { OrdonnanceEnCours } from '../../hooks/use-ordonnance-en-cours';
import type { ConclusionApi } from '../../types/api-schemas';
import {
  lireAptitude,
  LIBELLES_APTITUDE,
  TONS_APTITUDE,
} from '../../utils/aptitude';
import { conclusionEstAValider } from '../../utils/conclusion-status';

import { LigneChamp } from './ligne-champ';
import { OrdonnanceVue } from './ordonnance-vue';

interface ConclusionReserveeProps {
  termine: boolean;
  /** Accueil seulement : l'aptitude d'un conducteur, sans détail médical. */
  aptitudeDe?: ConclusionApi | null;
  montreAptitude: boolean;
  /** Accueil seulement ; absent pour le technicien. */
  ordonnance?: OrdonnanceEnCours;
}

/** Conclusion vue par un compte qui n'a pas à la lire (P3, P4). */
export function ConclusionReservee({
  termine,
  aptitudeDe,
  montreAptitude,
  ordonnance,
}: ConclusionReserveeProps) {
  const [ouverte, setOuverte] = useState(false);
  // Tant qu'un médecin n'a pas validé, l'aptitude n'est pas rendue (PRE-8).
  const aptitude =
    termine && !conclusionEstAValider(aptitudeDe)
      ? lireAptitude(aptitudeDe?.vision)
      : null;
  const ordonnances = (termine && ordonnance?.liste.data) || [];

  return (
    <div>
      <EtatVide icone={Lock} className="border-t border-border">
        <p className="font-medium text-foreground">
          Conclusion réservée au médecin et à l’agent de saisie.
        </p>
        <p>{termine ? 'Examen terminé.' : 'Examen en cours.'}</p>
      </EtatVide>

      {montreAptitude && (
        <LigneChamp libelle="Aptitude visuelle">
          {aptitude ? (
            <Badge variant={TONS_APTITUDE[aptitude]}>
              {LIBELLES_APTITUDE[aptitude]}
            </Badge>
          ) : (
            <Badge variant="neutre">Pas encore rendue</Badge>
          )}
        </LigneChamp>
      )}

      {termine && ordonnance?.liste.isError && (
        <Bandeau
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void ordonnance.liste.refetch()}
            >
              Réessayer
            </Button>
          }
        >
          L&apos;ordonnance n&apos;a pas pu être chargée.
        </Bandeau>
      )}

      {ordonnances.length > 0 && (
        <LigneChamp libelle="Ordonnance">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={ouverte}
            onClick={() => setOuverte((o) => !o)}
          >
            <FileText className="size-4" aria-hidden="true" />
            Consulter l’ordonnance
          </Button>
          {ouverte && (
            <OrdonnanceVue
              ordonnances={ordonnances}
              sortie="imprimer"
              onFermer={() => setOuverte(false)}
            />
          )}
        </LigneChamp>
      )}
    </div>
  );
}
