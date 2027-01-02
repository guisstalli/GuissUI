import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { AnalyticsFilters, AnalyticsVisualAcuity } from '../types/types';
import {
  analyticsFiltersToSearchParams,
  normalizeAnalyticsFilters,
} from '../utils/filters';

export const getAnalyticsVisualAcuity = (
  filters: AnalyticsFilters,
): Promise<AnalyticsVisualAcuity> => {
  const params = analyticsFiltersToSearchParams(
    normalizeAnalyticsFilters(filters),
  );
  // Décision clinique : l'acuité se compte par examen. L'API compte par
  // patient quand on ne le dit pas.
  params.set('unite', 'examen');
  return api.get<AnalyticsVisualAcuity>(
    `/analytics/visual-acuity/?${params.toString()}`,
    { silentErrors: true },
  );
};

export const getAnalyticsVisualAcuityQueryOptions = (
  filters: AnalyticsFilters,
) =>
  queryOptions({
    queryKey: [
      'analytics',
      'visual-acuity',
      normalizeAnalyticsFilters(filters),
    ],
    queryFn: () => getAnalyticsVisualAcuity(filters),
  });

export const useAnalyticsVisualAcuity = ({
  filters,
}: {
  filters: AnalyticsFilters;
}) => useQuery(getAnalyticsVisualAcuityQueryOptions(filters));
