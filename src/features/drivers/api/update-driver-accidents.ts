import { api } from '@/lib/api-client';

import type { DriverAccidents, DriverAccidentsInput } from '../types/accidents';

/**
 * Accidents portés par la fiche du conducteur (décision Q5) : une seule source
 * d'écriture, que les examens rappellent et font confirmer. Cette route, et non
 * la modification du permis, remet aussi la conclusion « à valider ».
 */
export const updateDriverAccidents = ({
  driverId,
  data,
}: {
  driverId: number;
  data: Partial<DriverAccidentsInput>;
}): Promise<DriverAccidents> =>
  api.patch(`/conducteurs/${driverId}/accidents/`, data);
