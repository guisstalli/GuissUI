import { useId } from 'react';

import { Badge } from '@/components/ui/badge';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { cn } from '@/lib/utils';

import type { TuileMesure } from '../../utils/mesures-du-jour';

const CADRES = {
  alerte: 'border-warning bg-warning-subtle',
  danger: 'border-danger bg-danger-subtle',
} as const;

/** Les mesures enregistrées, à relire avant de conclure. Lecture seule. */
export function MesuresDuJour({ tuiles }: { tuiles: TuileMesure[] }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-2">
      <LibelleSection id={id}>Mesures du jour</LibelleSection>
      <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {tuiles.map(({ nom, valeur, mention, ton }) => (
          <li
            key={nom}
            className={cn(
              'flex flex-col gap-1 rounded-lg border px-3 py-2.5',
              ton ? CADRES[ton] : 'border-border bg-surface-muted',
            )}
          >
            <span className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-text-secondary">
                {nom}
              </span>
              {mention && (
                <Badge variant={ton === 'danger' ? 'danger' : 'alerte'}>
                  {mention}
                </Badge>
              )}
            </span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {valeur}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
