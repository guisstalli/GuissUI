'use client';

import { Loader2, Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';

import type {
  OrdonnanceEnCours,
  VoletOrdonnance,
} from '../../hooks/use-ordonnance-en-cours';
import type { OrdonnanceMode } from '../../utils/ordonnance-schema';
import { OrdonnanceCorrectionSection } from '../ordonnance-correction-section';
import { OrdonnanceMedicamentsSection } from '../ordonnance-medicaments-section';

import { LignesOrdonnance } from './ordonnance-vue';

const TEXTES: Record<OrdonnanceMode, { titre: string; ajouter: string }> = {
  optique: {
    titre: 'Correction optique',
    ajouter: 'Ajouter la correction prescrite',
  },
  medicamenteuse: { titre: 'Médicaments', ajouter: 'Ajouter des médicaments' },
};

function Partie({
  volet,
  ordonnance,
  children,
}: {
  volet: VoletOrdonnance;
  ordonnance: OrdonnanceEnCours;
  children: ReactNode;
}) {
  const { titre, ajouter } = TEXTES[volet.mode];
  const enregistree = ordonnance.enregistrees[volet.mode];
  const occupe = volet.mode === 'optique' && ordonnance.repriseEnCours;

  if (!volet.ouvert && !enregistree) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={occupe}
        onClick={() => void ordonnance.ouvrir(volet.mode)}
      >
        {occupe ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Plus className="size-4" aria-hidden="true" />
        )}
        {ajouter}
      </Button>
    );
  }

  return (
    <section
      aria-label={titre}
      className="w-full space-y-3 rounded-lg border border-border bg-surface-muted p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{titre}</h3>
        {volet.ouvert ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={volet.fermer}
          >
            {enregistree ? 'Annuler la modification' : "Retirer l'ordonnance"}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void ordonnance.ouvrir(volet.mode)}
          >
            Modifier
          </Button>
        )}
      </div>
      {volet.ouvert
        ? children
        : enregistree && <LignesOrdonnance ordonnance={enregistree} />}
    </section>
  );
}

/** Ordonnance du médecin dans la conclusion ; elle part avec « Terminer l'examen ». */
export function BlocOrdonnance({
  ordonnance,
}: {
  ordonnance: OrdonnanceEnCours;
}) {
  const { liste, enregistrees, medicaments, optique } = ordonnance;
  const [ajout, setAjout] = useState(false);

  // Sans la liste, écrire pourrait remplacer une ordonnance qu'on ne voit pas.
  if (liste.isError) {
    return (
      <Bandeau
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void liste.refetch()}
          >
            Réessayer
          </Button>
        }
      >
        L&apos;ordonnance n&apos;a pas pu être chargée.
      </Bandeau>
    );
  }
  if (!liste.data) {
    return <p className="text-sm text-muted-foreground">Chargement…</p>;
  }

  const vide =
    !enregistrees.medicamenteuse &&
    !enregistrees.optique &&
    !medicaments.ouvert &&
    !optique.ouvert;
  if (vide && !ajout) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setAjout(true)}
      >
        <Plus className="size-4" aria-hidden="true" />
        Ajouter une ordonnance
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Partie volet={optique} ordonnance={ordonnance}>
        {ordonnance.repriseEchouee ? (
          <Bandeau>
            La correction n&apos;a pas pu être reprise de la réfraction.
            Saisissez-la ici.
          </Bandeau>
        ) : !enregistrees.optique && ordonnance.repriseMesuree ? (
          <Bandeau>
            Aucune correction n&apos;est prescrite en réfraction : les valeurs
            ci-dessous sont celles mesurées. Vérifiez chacune d&apos;elles.
          </Bandeau>
        ) : (
          !enregistrees.optique && (
            <p className="text-[13px] text-muted-foreground">
              Reprise de la correction prescrite en réfraction. Vérifiez chaque
              valeur.
            </p>
          )
        )}
        <OrdonnanceCorrectionSection form={optique.form} />
      </Partie>
      <Partie volet={medicaments} ordonnance={ordonnance}>
        <OrdonnanceMedicamentsSection
          form={medicaments.form}
          medicaments={medicaments.medicaments}
        />
      </Partie>
    </div>
  );
}
