import { Badge } from '@/components/ui/badge/badge';

import type { Gravite } from '../types/types';

const GRAVITES = {
  critique: { libelle: 'Critique', variant: 'danger' },
  majeure: { libelle: 'Majeure', variant: 'alerte' },
  mineure: { libelle: 'Mineure', variant: 'neutre' },
} as const;

export const libelleGravite = (gravite: Gravite) => GRAVITES[gravite].libelle;

export function BadgeGravite({ gravite }: { gravite: Gravite }) {
  const { libelle, variant } = GRAVITES[gravite];
  return <Badge variant={variant}>{libelle}</Badge>;
}
