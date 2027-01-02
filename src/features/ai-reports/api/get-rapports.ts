import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import type { DjangoPaginatedResponse } from '@/types/api';

import { REPORT_STATUS, type ReportListItem } from '../types';

const INTERVALLE_EN_COURS_MS = 5000;

/**
 * Tous les rapports, du plus récent au plus ancien. L'API ne filtre que sur un
 * état à la fois et ne compte pas par état : les tuiles regroupent ici.
 */
export const getRapports = () =>
  fetchAllPages(
    (page) =>
      api.get<DjangoPaginatedResponse<ReportListItem>>('/ai-reports/', {
        params: page,
        silentErrors: true,
      }),
    100,
  );

/** `list` : le préfixe que l'avis « rapport prêt » rafraîchit. */
export const getRapportsQueryOptions = () =>
  queryOptions({ queryKey: ['ai-reports', 'list'], queryFn: getRapports });

/** La liste se relit seule tant qu'un rapport est en cours. */
export const useRapports = () =>
  useQuery({
    ...getRapportsQueryOptions(),
    refetchInterval: ({ state }) =>
      state.data?.results.some(({ status }) => status === REPORT_STATUS.PENDING)
        ? INTERVALLE_EN_COURS_MS
        : false,
  });
