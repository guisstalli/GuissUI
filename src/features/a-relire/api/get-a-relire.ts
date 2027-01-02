import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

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

/**
 * Toutes les lignes d'un motif, du plus ancien au plus récent. L'API trie à
 * l'envers et type par type : il faut donc tout lire pour connaître le plus
 * ancien.
 */
export const useARelireParAnciennete = (
  motif: Motif,
  { enabled = true }: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: ['a-relire', 'par-anciennete', motif],
    queryFn: async () => {
      const { count, results } = await fetchAllPages(
        (page) => getARelire({ motif, ...page }),
        200,
      );
      return {
        count,
        results: [...results].sort((a, b) => a.date.localeCompare(b.date)),
      };
    },
    staleTime: 60_000,
    enabled,
  });
