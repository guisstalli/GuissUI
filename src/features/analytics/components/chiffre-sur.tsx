import type { ComponentProps } from 'react';

import { Chiffre } from '@/components/ui/chiffre/chiffre';

import { ecrire } from '../utils/ecriture';

interface ChiffreSurProps
  extends Omit<ComponentProps<typeof Chiffre>, 'valeur' | 'unite'> {
  n: number;
  /** L'effectif : toujours écrit à côté du nombre. */
  total: number;
  plancher: number;
}

/** « 55 sur 293 ». Un effectif trop petit s'écrit seul, sans le compte. */
export function ChiffreSur({ n, total, plancher, ...reste }: ChiffreSurProps) {
  if (total < plancher) {
    return (
      <Chiffre
        {...reste}
        ton="neutre"
        valeur={ecrire(total, plancher)}
        unite={total === 0 ? 'mesure' : 'mesures'}
      />
    );
  }
  return (
    <Chiffre
      {...reste}
      valeur={ecrire(n, plancher)}
      unite={`sur ${ecrire(total, plancher)}`}
    />
  );
}
