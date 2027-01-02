'use client';

import { Minus, Plus } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { classeChamp } from '@/components/ui/input';

import {
  libelleClasseAge,
  PERIODES,
  PUBLICS,
  SEXES,
  type FiltresPage,
} from '../utils/filtres-page';

function Choix({
  libelle,
  valeur,
  options,
  onChange,
}: {
  libelle: string;
  valeur: string;
  options: ReadonlyArray<{ valeur: string; libelle: string }>;
  onChange: (valeur: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex w-full min-w-0 flex-col gap-1 sm:w-48">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {libelle}
      </label>
      <select
        id={id}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        className={classeChamp}
      >
        {options.map((option) => (
          <option key={option.valeur} value={option.valeur}>
            {option.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Filtres de la page : chaque choix s'applique tout de suite. */
export function BarreFiltres({
  filtres,
  sites,
  classesAge,
  onChange,
}: {
  filtres: FiltresPage;
  sites: ReadonlyArray<{ id: number; libelle: string }>;
  classesAge: readonly string[];
  onChange: (changement: Partial<FiltresPage>) => void;
}) {
  // Un filtre actif ne se cache pas.
  const [plus, setPlus] = useState(Boolean(filtres.sexe || filtres.age));

  return (
    <section
      aria-label="Filtres"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
    >
      <Choix
        libelle="Site"
        valeur={String(filtres.site ?? '')}
        options={[
          { valeur: '', libelle: 'Tous les sites' },
          ...sites.map(({ id, libelle }) => ({ valeur: String(id), libelle })),
        ]}
        onChange={(site) => onChange({ site: Number(site) || undefined })}
      />
      <Choix
        libelle="Période"
        valeur={filtres.periode}
        options={PERIODES}
        onChange={(periode) =>
          onChange({ periode: periode as FiltresPage['periode'] })
        }
      />
      <Choix
        libelle="Public"
        valeur={filtres.public}
        options={PUBLICS}
        onChange={(valeur) =>
          onChange({ public: valeur as FiltresPage['public'] })
        }
      />
      {plus && (
        <>
          <Choix
            libelle="Sexe"
            valeur={filtres.sexe ?? ''}
            options={[{ valeur: '', libelle: 'Tous' }, ...SEXES]}
            onChange={(sexe) =>
              onChange({ sexe: (sexe || undefined) as FiltresPage['sexe'] })
            }
          />
          <Choix
            libelle="Âge"
            valeur={filtres.age ?? ''}
            options={[
              { valeur: '', libelle: 'Tous les âges' },
              ...classesAge.map((classe) => ({
                valeur: classe,
                libelle: libelleClasseAge(classe),
              })),
            ]}
            onChange={(age) => onChange({ age: age || undefined })}
          />
        </>
      )}
      <Button
        type="button"
        variant="ghost"
        aria-expanded={plus}
        onClick={() => {
          // Replier les filtres les enlève : sinon ils agiraient sans se voir.
          if (plus && (filtres.sexe || filtres.age)) {
            onChange({ sexe: undefined, age: undefined });
          }
          setPlus(!plus);
        }}
      >
        {plus ? (
          <Minus className="size-4" aria-hidden="true" />
        ) : (
          <Plus className="size-4" aria-hidden="true" />
        )}
        {plus ? 'Moins de filtres' : 'Plus de filtres'}
      </Button>
    </section>
  );
}
