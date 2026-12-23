'use client';

import { useId } from 'react';

import type { ModificationRegle, Regle } from '../../types/regles';

import { ChoixPersonnes } from './choix-personnes';

type ChoixDestinatairesProps = {
  regle: Regle;
  onChange: (modification: ModificationRegle) => void;
};

/** Une permission ET des personnes : les deux s'ajoutent, comme côté serveur. */
export function ChoixDestinataires({
  regle,
  onChange,
}: ChoixDestinatairesProps) {
  const id = useId();

  return (
    <fieldset
      aria-label={`Qui est prévenu : ${regle.libelle}`}
      className="space-y-4 rounded-lg border bg-background p-4"
    >
      <div className="space-y-1.5">
        <label htmlFor={`${id}-permission`} className="text-sm font-medium">
          Tous ceux qui ont une permission
        </label>
        <select
          id={`${id}-permission`}
          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={regle.permission ?? ''}
          onChange={(evenement) =>
            onChange({ permission: evenement.target.value || null })
          }
        >
          <option value="">Aucune permission</option>
          {regle.permissions_disponibles.map((permission) => (
            <option key={permission.valeur} value={permission.valeur}>
              {permission.libelle}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Et ces personnes</p>
        <ChoixPersonnes
          personnes={regle.personnes}
          onChange={(personnes) => onChange({ personnes })}
        />
      </div>
    </fieldset>
  );
}
