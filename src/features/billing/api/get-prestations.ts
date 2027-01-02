import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

import type { Prestation } from '../types/schemas';

/** Enveloppe LimitOffsetPagination du backend (get_paginated_response). */
type PaginatedPrestations = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Prestation[];
};

// L'endpoint est PAGINÉ : on déplie `.results` pour exposer un tableau plat
// (sinon `.length`/`.map` opèrent sur l'enveloppe → « undefined »).
const getPrestations = async (actives: boolean): Promise<Prestation[]> => {
  const res = await fetchAllPages<Prestation>(
    ({ limit, offset }) =>
      api.get<PaginatedPrestations>('/billing/prestations/', {
        params: { limit, offset, active_only: actives || undefined },
      }),
    200,
  );
  return res.results;
};

interface PrestationsOptions {
  /** Seulement celles proposées sur les nouvelles factures. */
  actives?: boolean;
}

export const getPrestationsQueryOptions = ({
  actives = false,
}: PrestationsOptions = {}) =>
  queryOptions({
    queryKey: ['prestations', { actives }],
    queryFn: () => getPrestations(actives),
    staleTime: 5 * 60 * 1000, // 5 minutes — catalogue changes rarely
  });

export const usePrestations = (options?: PrestationsOptions) =>
  useQuery(getPrestationsQueryOptions(options));
