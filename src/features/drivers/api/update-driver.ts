import { api } from '@/lib/api-client';

import type { PermisPourApi } from '../types/permis';
import type { Driver } from '../types/schemas';

/** Tous les champs sont facultatifs : seuls ceux qui ont changé partent. */
export const updateDriver = ({
  id,
  data,
}: {
  id: number;
  data: Partial<PermisPourApi>;
}): Promise<Driver> => api.put(`/conducteurs/${id}/edit/`, data);
