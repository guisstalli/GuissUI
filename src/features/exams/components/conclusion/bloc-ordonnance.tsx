'use client';

import { Loader2, Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useWatch } from 'react-hook-form';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';

import type {
  OrdonnanceEnCours,
  VoletOrdonnance,
} from '../../hooks/use-ordonnance-en-cours';
import {
  correctionDiffere,
  ecrireValeurCorrection,
  LIBELLES_CORRECTION,
} from '../../utils/correction-ordonnance';
import { ecrireCorrection } from '../../utils/ordonnance-lecture';
import type {
  OrdonnanceMode,
  PrescriptionData,
} from '../../utils/ordonnance-schema';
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

/** Dit ce que la réfraction a changé depuis l'ouverture, et fait choisir. */
function RefractionChangee({
  ordonnance: { optique, suivi, enregistrees },
}: {
  ordonnance: OrdonnanceEnCours;
}) {
  const { alerte } = suivi;
  const champs = alerte?.type === 'ecarts' ? alerte.champs : [];
  const saisies = useWatch({ control: optique.form.control, name: champs });
  if (!alerte) return null;
  const garder = (
    <Button type="button" variant="outline" size="sm" onClick={suivi.garder}>
      Garder ma saisie
    </Button>
  );

  if (alerte.type === 'retiree') {
    return (
      <Bandeau action={garder}>
        La réfraction ne prescrit plus de correction.{' '}
        {enregistrees.optique
          ? 'Annulez la modification, ou gardez ces valeurs.'
          : 'Retirez l’ordonnance, ou gardez ces valeurs.'}
      </Bandeau>
    );
  }
  if (alerte.type === 'mise-a-jour') {
    return (
      <Bandeau>
        La réfraction a changé : valeurs mises à jour. Vérifiez chacune
        d&apos;elles.
      </Bandeau>
    );
  }
  return (
    <Bandeau
      action={
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={suivi.reprendre}>
            Reprendre la réfraction
          </Button>
          {garder}
        </div>
      }
    >
      <p>
        La réfraction a changé, et vous aviez modifié ces valeurs. Choisissez
        avant de terminer.
      </p>
      <ul>
        {champs.map((champ, i) => (
          <li key={champ}>
            {LIBELLES_CORRECTION[champ]} :{' '}
            {ecrireValeurCorrection(champ, saisies[i])} ici,{' '}
            {ecrireValeurCorrection(champ, alerte.refraction[champ])} en
            réfraction
          </li>
        ))}
      </ul>
    </Bandeau>
  );
}

/** L'ordonnance déjà enregistrée ne suit pas la réfraction : on le dit. */
function EcartEnregistre({ ordonnance }: { ordonnance: OrdonnanceEnCours }) {
  const { enregistrees, prescrite } = ordonnance;
  const ecrite = (
    enregistrees.optique?.prescription_data as PrescriptionData | null
  )?.correction_optique;
  if (!ecrite || !prescrite || !correctionDiffere(ecrite, prescrite)) {
    return null;
  }
  return (
    <Bandeau className="w-full">
      L&apos;ordonnance enregistrée diffère de la correction prescrite en
      réfraction : {ecrireCorrection(prescrite)}. Modifiez-la si elle doit
      suivre.
    </Bandeau>
  );
}

/** Ordonnance du médecin dans la conclusion ; elle part avec « Terminer l'examen ». */
export function BlocOrdonnance({
  ordonnance,
}: {
  ordonnance: OrdonnanceEnCours;
}) {
  const { liste, enregistrees, medicaments, optique, suivi } = ordonnance;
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
      <EcartEnregistre ordonnance={ordonnance} />
      <Partie volet={optique} ordonnance={ordonnance}>
        {suivi.alerte && <RefractionChangee ordonnance={ordonnance} />}
        {ordonnance.repriseEchouee && !suivi.alerte ? (
          <Bandeau>
            La correction n&apos;a pas pu être reprise de la réfraction.
            Saisissez-la ici.
          </Bandeau>
        ) : !enregistrees.optique &&
          !suivi.prescrite &&
          suivi.alerte?.type !== 'retiree' ? (
          <Bandeau>
            Aucune correction n&apos;est prescrite en réfraction : les valeurs
            ci-dessous sont celles mesurées. Vérifiez chacune d&apos;elles.
          </Bandeau>
        ) : (
          !enregistrees.optique &&
          !suivi.alerte &&
          ordonnance.prescrite && (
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
