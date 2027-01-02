import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { AnalyticsFilters, AnalyticsSymptoms } from '../types/types';
import {
  analyticsFiltersToSearchParams,
  normalizeAnalyticsFilters,
} from '../utils/filters';

const buildSymptomsUrl = (filters: AnalyticsFilters) => {
  const queryString = analyticsFiltersToSearchParams(filters).toString();
  return queryString
    ? `/analytics/symptoms-diagnostics/?${queryString}`
    : '/analytics/symptoms-diagnostics/';
};

export const getAnalyticsSymptoms = (
  filters: AnalyticsFilters,
): Promise<AnalyticsSymptoms> => {
  const normalizedFilters = normalizeAnalyticsFilters(filters);
  const endpoint = buildSymptomsUrl(normalizedFilters);

  return api.get<AnalyticsSymptoms>(endpoint, { silentErrors: true });
};

export const getAnalyticsSymptomsQueryOptions = (filters: AnalyticsFilters) => {
  const normalizedFilters = normalizeAnalyticsFilters(filters);

  return queryOptions({
    queryKey: ['analytics', 'symptoms', normalizedFilters],
    queryFn: () => getAnalyticsSymptoms(normalizedFilters),
  });
};

type UseAnalyticsSymptomsOptions = {
  filters: AnalyticsFilters;
  enabled?: boolean;
};

export const useAnalyticsSymptoms = ({
  filters,
  enabled = true,
}: UseAnalyticsSymptomsOptions) => {
  return useQuery({
    ...getAnalyticsSymptomsQueryOptions(filters),
    enabled,
  });
};
