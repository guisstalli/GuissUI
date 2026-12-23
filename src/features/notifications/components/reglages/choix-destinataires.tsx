'use client';

import { useId, useState } from 'react';

import type { ModificationRegle, Regle } from '../../types/regles';

import { ChoixPersonnes } from './choix-personnes';

type ChoixDestinatairesProps = {
  regle: Regle;
  onChange: (modification: ModificationRegle) => void;
};

type Mode = 'permission' | 'personnes';

const MODES: { mode: Mode; libelle: string }[] = [
  { mode: 'permission', libelle: 'Tous ceux qui ont une permission' },
  { mode: 'personnes', libelle: 'Des personnes choisies' },
];

/** L'un OU l'autre : choisir une permission vide la liste, et inversement. */
export function ChoixDestinataires({
  regle,
  onChange,
}: ChoixDestinatairesProps) {
  const id = useId();
  const [mode, setMode] = useState<Mode>(
    regle.permission || regle.personnes.length === 0
      ? 'permission'
      : 'personnes',
  );

  return (
    <fieldset
      aria-label={`Qui est prévenu : ${regle.libelle}`}
      className="space-y-3 rounded-lg border bg-background p-4"
    >
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        {MODES.map((option) => (
          <label
            key={option.mode}
            className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="radio"
              name={`${id}-mode`}
              className="size-4 accent-primary"
              checked={mode === option.mode}
              onChange={() => setMode(option.mode)}
            />
            {option.libelle}
          </label>
        ))}
      </div>
      {mode === 'permission' ? (
        <div className="space-y-1.5">
          <label
            htmlFor={`${id}-permission`}
            className="text-[13px] font-medium"
          >
            Permission
          </label>
          <select
            id={`${id}-permission`}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={regle.permission ?? ''}
            onChange={(evenement) =>
              onChange({
                permission: evenement.target.value || null,
                personnes: [],
              })
            }
          >
            <option value="">Choisir une permission</option>
            {regle.permissions_disponibles.map((permission) => (
              <option key={permission.valeur} value={permission.valeur}>
                {permission.libelle}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <ChoixPersonnes
          personnes={regle.personnes}
          onChange={(personnes) => onChange({ permission: null, personnes })}
        />
      )}
    </fieldset>
  );
}
