import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import {
  pageARelireSchema,
  type LigneARelire,
  type Motif,
} from '../types/schemas';

export type ARelireParams = {
  motif?: Motif;
  limit?: number;
  offset?: number;
};

export type PageARelire = {
  count: number;
  next: string | null;
  previous: string | null;
  results: LigneARelire[];
};

/** GET /analytics/a-relire/ — nominatif : réservé au droit de lire un patient. */
export const getARelire = async (
  params: ARelireParams = {},
): Promise<PageARelire> => {
  const reponse = await api.get('/analytics/a-relire/', { params });
  return pageARelireSchema.parse(reponse);
};

export const getARelireQueryOptions = (params: ARelireParams = {}) =>
  queryOptions({
    queryKey: ['a-relire', params],
    queryFn: () => getARelire(params),
  });

export const useARelire = (params: ARelireParams = {}) =>
  useQuery(getARelireQueryOptions(params));
