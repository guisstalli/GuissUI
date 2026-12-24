'use client';

import { useId, useState } from 'react';

import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/cn';

import { LIBELLES_CANAL, type Canal } from '../../types/centre';
import type { ModificationRegle, Regle } from '../../types/regles';
import {
  libelleDestinataires,
  manqueRegle,
} from '../../utils/brouillon-regles';

import { ChoixDestinataires } from './choix-destinataires';

type RegleLigneProps = {
  /** Ce que le serveur a enregistré. */
  origine: Regle;
  /** Ce que l'écran montre, saisie en cours comprise. */
  regle: Regle;
  onChange: (modification: ModificationRegle) => void;
};

export function RegleLigne({ origine, regle, onChange }: RegleLigneProps) {
  const id = useId();
  const [choixOuvert, setChoixOuvert] = useState(false);
  const indisponible = regle.indisponible_raison !== '';
  const inactive = indisponible || !regle.active;
  const manque = manqueRegle(regle);
  const destinatairesModifiables =
    !inactive && regle.permissions_disponibles.length > 0;

  const basculerCanal = (canal: Canal) =>
    onChange({
      canaux: regle.canaux.includes(canal)
        ? regle.canaux.filter((c) => c !== canal)
        : regle.canaux_disponibles.filter(
            (c) => c === canal || regle.canaux.includes(c),
          ),
    });

  return (
    <li className="border-t py-4">
      <div
        role="group"
        aria-labelledby={`${id}-libelle`}
        className="grid gap-x-6 gap-y-3 lg:grid-cols-[2fr_1fr_1fr] lg:items-center"
      >
        <div className="flex items-start gap-3">
          <Switch
            checked={!indisponible && regle.active}
            disabled={indisponible}
            aria-labelledby={`${id}-libelle`}
            aria-describedby={indisponible ? `${id}-raison` : undefined}
            className="mt-0.5"
            onCheckedChange={(active) => onChange({ active })}
          />
          <div className="min-w-0">
            <p
              id={`${id}-libelle`}
              className={cn(
                'text-[15px] font-medium',
                inactive && 'text-muted-foreground',
              )}
            >
              {regle.libelle}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {libelleDestinataires(origine, regle)}
              {destinatairesModifiables && (
                <button
                  type="button"
                  className="ml-2 font-medium text-primary underline underline-offset-2"
                  aria-expanded={choixOuvert}
                  aria-label={`Changer qui est prévenu : ${regle.libelle}`}
                  onClick={() => setChoixOuvert(!choixOuvert)}
                >
                  {choixOuvert ? 'Fermer' : 'Changer'}
                </button>
              )}
            </p>
            {indisponible && (
              <p
                id={`${id}-raison`}
                className="mt-1 text-[13px] text-amber-800 dark:text-amber-200"
              >
                {regle.indisponible_raison}
              </p>
            )}
          </div>
        </div>
        <div
          role="group"
          aria-label={`Canaux : ${regle.libelle}`}
          className={cn('flex flex-wrap gap-1.5', inactive && 'opacity-55')}
        >
          {regle.canaux_disponibles.map((canal) => {
            const choisi = regle.canaux.includes(canal);
            return (
              <button
                key={canal}
                type="button"
                aria-pressed={choisi}
                disabled={inactive}
                onClick={() => basculerCanal(canal)}
                className={cn(
                  'min-h-9 rounded-full border px-3 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed',
                  choisi
                    ? 'border-primary bg-primary-subtle text-sky-800 dark:text-sky-200'
                    : 'border-slate-400 bg-card text-foreground',
                )}
              >
                {LIBELLES_CANAL[canal]}
              </button>
            );
          })}
        </div>
        {regle.moments.length > 1 ? (
          <select
            aria-label={`Moment : ${regle.libelle}`}
            value={regle.moment}
            disabled={inactive}
            onChange={(evenement) =>
              onChange({ moment: evenement.target.value })
            }
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-55"
          >
            {regle.moments.map((moment) => (
              <option key={moment.valeur} value={moment.valeur}>
                {moment.libelle}
              </option>
            ))}
          </select>
        ) : (
          <p className={cn('text-sm', inactive && 'text-muted-foreground')}>
            {regle.moments[0]?.libelle}
          </p>
        )}
      </div>
      {manque && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {manque}
        </p>
      )}
      {destinatairesModifiables && choixOuvert && (
        <div className="mt-3 lg:max-w-2xl">
          <ChoixDestinataires regle={regle} onChange={onChange} />
        </div>
      )}
    </li>
  );
}
