import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/** Un lot d'écritures faites par une automatisation. */
type Lot = {
  id: number;
  statut: 'applique' | 'partiel' | 'defait';
  created: string;
};

export const getLotsQueryOptions = () =>
  queryOptions<Lot[]>({
    queryKey: ['operations', 'lots'],
    queryFn: () => api.get('/operations/lots/'),
  });

export const useLots = () => useQuery(getLotsQueryOptions());
