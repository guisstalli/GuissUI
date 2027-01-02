'use client';

import { useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';

import { MesureChamp } from './mesure-champ';

const YEUX = [
  { cle: 'od', libelle: 'Œil droit (OD)' },
  { cle: 'og', libelle: 'Œil gauche (OG)' },
] as const;

type Oeil = (typeof YEUX)[number]['cle'];

interface CarteMesureProps {
  titre: string;
  sousTitre: string;
  unite: string;
  /** Chemin des deux champs, avant `od` et `og` : « ocularTension. ». */
  prefixe: string;
  /** Avis non bloquant sur la valeur d'un œil. */
  avis: (valeur: number, oeil: Oeil) => string | null;
}

/** Une mesure prise sur les deux yeux, dans son cadre, avec son unité. */
export function CarteMesure({
  titre,
  sousTitre,
  unite,
  prefixe,
  avis,
}: CarteMesureProps) {
  const form = useFormContext();
  const id = useId();
  const valeurs = useWatch({
    control: form.control,
    name: YEUX.map(({ cle }) => prefixe + cle),
  });
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-3 rounded-lg border border-border bg-card px-4 py-3.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 id={id} className="text-base font-semibold text-foreground">
            {titre}
          </h3>
          <p className="text-xs text-muted-foreground">{sousTitre}</p>
        </div>
        <Badge variant="neutre">{unite}</Badge>
      </div>
      {YEUX.map(({ cle, libelle }, i) => (
        <MesureChamp
          key={cle}
          name={prefixe + cle}
          nom={`${titre}, ${libelle}, en ${unite}`}
          libelle={libelle}
          avis={
            typeof valeurs[i] === 'number'
              ? avis(valeurs[i] as number, cle)
              : null
          }
        />
      ))}
    </section>
  );
}
