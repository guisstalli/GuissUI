'use client';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import { Skeleton } from '@/components/ui/skeleton';

export type Requete = { isError: boolean; refetch: () => unknown };

/** Ce qu'un onglet montre tant que ses chiffres ne sont pas tous là. */
export function EtatOnglet({ requetes }: { requetes: Requete[] }) {
  const echecs = requetes.filter(({ isError }) => isError);
  if (echecs.length > 0) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => echecs.forEach(({ refetch }) => void refetch())}
          >
            Réessayer
          </Button>
        }
      >
        Les chiffres n&apos;ont pas pu être chargés. Ce n&apos;est pas un zéro.
      </Bandeau>
    );
  }
  return (
    <div
      role="status"
      aria-label="Chargement des chiffres"
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}
