import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/** Classes d'âge du serveur (« 2-5 », « 60+ »), valeurs du filtre `age_band`. */
export const getClassesAge = async (): Promise<string[]> =>
  (
    await api.get<{ classes: string[] }>('/analytics/classes-age/', {
      silentErrors: true,
    })
  ).classes;

export const getClassesAgeQueryOptions = () =>
  queryOptions({
    queryKey: ['analytics', 'classes-age'],
    queryFn: getClassesAge,
  });

export const useClassesAge = () => useQuery(getClassesAgeQueryOptions());
