'use client';

import { Skeleton } from '@/components/ui/skeleton';

import { useRappels } from '../api/get-rappels';

import { EchecChargement } from './echec-chargement';

/** Un rappel presque toujours écarté est mal réglé : il faut pouvoir le voir. */
export function RappelsConclusion({ plancher }: { plancher: number }) {
  const rappels = useRappels();
  if (rappels.isPending) return <Skeleton className="h-48 rounded-xl" />;
  if (!rappels.data) {
    return (
      <EchecChargement
        quoi="Les rappels n'ont pas pu être chargés."
        onReessayer={rappels.refetch}
      />
    );
  }
  const ecrire = (n: number) => (n > 0 && n < plancher ? `< ${plancher}` : n);
  return (
    <section
      aria-labelledby="rappels-conclusion"
      className="rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <h2 id="rappels-conclusion" className="text-sm font-semibold">
        Rappels à la conclusion
      </h2>
      <p className="mb-2 text-xs text-muted-foreground">
        Le médecin confirme ou écarte, avec un motif · tous les examens
      </p>
      <dl className="divide-y divide-border text-sm">
        {rappels.data.map(({ code, libelle, emis, ecartes }) => (
          <div key={code} className="flex justify-between gap-4 py-2.5">
            <dt>{libelle}</dt>
            <dd className="shrink-0 font-semibold tabular-nums">
              écartés {ecrire(ecartes)} sur {ecrire(emis)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        Seuil à revoir si presque tous sont écartés.
      </p>
    </section>
  );
}
