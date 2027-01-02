import type { ComponentProps } from 'react';

import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { Skeleton } from '@/components/ui/skeleton';

export type EtatRequete = { isPending: boolean; isError: boolean };

interface ChiffreChargeProps extends ComponentProps<typeof Chiffre> {
  /** Requête d'où vient le chiffre. */
  requete: EtatRequete;
}

/** Chiffre du tableau de bord : en attente, chargé, ou indisponible. */
export function ChiffreCharge({ requete, ...chiffre }: ChiffreChargeProps) {
  if (requete.isPending) {
    return (
      <Skeleton
        role="status"
        aria-label="Chargement du chiffre"
        className="h-24 rounded-xl"
      />
    );
  }
  return requete.isError ? (
    <Chiffre
      {...chiffre}
      valeur={undefined}
      unite={undefined}
      sousTexte="Indisponible. Ce n'est pas un zéro."
    />
  ) : (
    <Chiffre {...chiffre} />
  );
}
