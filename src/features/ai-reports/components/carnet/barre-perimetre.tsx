'use client';

import { useId } from 'react';

import { classeChamp } from '@/components/ui/input';
import { cn } from '@/utils/cn';

import { PERIODES, PUBLICS, type PerimetreCarnet } from '../../utils/perimetre';

export type SiteDuPerimetre = { id: number; libelle: string };

/** Site, période et public lus par l'assistant pour répondre. */
export function BarrePerimetre({
  perimetre,
  sites,
  occupe,
  onChange,
}: {
  perimetre: PerimetreCarnet;
  sites: SiteDuPerimetre[];
  occupe: boolean;
  onChange: (suivant: PerimetreCarnet) => void;
}) {
  const id = useId();
  const champ = cn(classeChamp, 'h-8 w-auto max-w-44');

  return (
    <div
      role="group"
      aria-label="Périmètre des réponses"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border-strong pb-3 text-[13px]"
    >
      <span className="text-xs font-bold uppercase tracking-[.06em]">
        Périmètre
      </span>
      <label htmlFor={`${id}-site`} className="flex items-center gap-1.5">
        Site
        <select
          id={`${id}-site`}
          className={champ}
          disabled={occupe}
          value={perimetre.site ?? ''}
          onChange={({ target }) =>
            onChange({
              ...perimetre,
              site: target.value ? Number(target.value) : null,
            })
          }
        >
          <option value="">Tous sites</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.libelle}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={`${id}-periode`} className="flex items-center gap-1.5">
        Période
        <select
          id={`${id}-periode`}
          className={champ}
          disabled={occupe}
          value={perimetre.periode}
          onChange={({ target }) =>
            onChange({
              ...perimetre,
              periode: target.value as PerimetreCarnet['periode'],
            })
          }
        >
          {PERIODES.map(({ valeur, libelle }) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={`${id}-public`} className="flex items-center gap-1.5">
        Public
        <select
          id={`${id}-public`}
          className={champ}
          disabled={occupe}
          value={perimetre.public}
          onChange={({ target }) =>
            onChange({
              ...perimetre,
              public: target.value as PerimetreCarnet['public'],
            })
          }
        >
          {PUBLICS.map(({ valeur, libelle }) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </label>
      <span className="text-xs text-muted-foreground">
        Changer le périmètre repose la dernière question.
      </span>
    </div>
  );
}
