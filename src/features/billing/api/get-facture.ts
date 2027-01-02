import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Facture } from '../types/schemas';

export const getFacture = (
  id: number,
  options?: { silentErrors?: boolean },
): Promise<Facture> => api.get(`/billing/factures/${id}/`, options);

export const getFactureQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['factures', id],
    queryFn: () => getFacture(id),
    enabled: !!id,
  });

export const useFacture = (id: number) => useQuery(getFactureQueryOptions(id));
