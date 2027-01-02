import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

import type { Site, SiteListResponse } from '../types';

/** GET /depistage/sites/active/ : ouvert à toute personne connectée. */
export const getActiveSites = async (): Promise<Site[]> => {
  const { results } = await fetchAllPages(
    (page) =>
      api.get<SiteListResponse>('/depistage/sites/active/', { params: page }),
    100,
  );
  return results;
};

export const getActiveSitesQueryOptions = () =>
  queryOptions({ queryKey: ['sites', 'actifs'], queryFn: getActiveSites });

export const useActiveSites = () => useQuery(getActiveSitesQueryOptions());
