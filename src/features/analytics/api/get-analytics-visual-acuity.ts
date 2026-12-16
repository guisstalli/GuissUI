import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import {
  UNITE_ACUITE_DEFAUT,
  type AnalyticsFilters,
  type AnalyticsVisualAcuity,
  type UniteAcuite,
} from '../types/types';
import {
  analyticsFiltersToSearchParams,
  normalizeAnalyticsFilters,
} from '../utils/filters';

const buildVisualAcuityUrl = (
  filters: AnalyticsFilters,
  unite: UniteAcuite,
) => {
  const params = analyticsFiltersToSearchParams(filters);
  params.set('unite', unite);
  const queryString = params.toString();
  return queryString
    ? `/analytics/visual-acuity/?${queryString}`
    : '/analytics/visual-acuity/';
};

export const getAnalyticsVisualAcuity = (
  filters: AnalyticsFilters,
  unite: UniteAcuite = UNITE_ACUITE_DEFAUT,
): Promise<AnalyticsVisualAcuity> => {
  const normalizedFilters = normalizeAnalyticsFilters(filters);
  const endpoint = buildVisualAcuityUrl(normalizedFilters, unite);

  return api.get<AnalyticsVisualAcuity>(endpoint);
};

export const getAnalyticsVisualAcuityQueryOptions = (
  filters: AnalyticsFilters,
  unite: UniteAcuite = UNITE_ACUITE_DEFAUT,
) => {
  const normalizedFilters = normalizeAnalyticsFilters(filters);

  return queryOptions({
    queryKey: ['analytics', 'visual-acuity', normalizedFilters, unite],
    queryFn: () => getAnalyticsVisualAcuity(normalizedFilters, unite),
  });
};

type UseAnalyticsVisualAcuityOptions = {
  filters: AnalyticsFilters;
  unite?: UniteAcuite;
  enabled?: boolean;
};

export const useAnalyticsVisualAcuity = ({
  filters,
  unite = UNITE_ACUITE_DEFAUT,
  enabled = true,
}: UseAnalyticsVisualAcuityOptions) => {
  return useQuery({
    ...getAnalyticsVisualAcuityQueryOptions(filters, unite),
    enabled,
  });
};
