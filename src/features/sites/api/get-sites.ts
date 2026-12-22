import { useQuery, queryOptions } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

import { SiteListResponse } from '../types';

export const getSites = ({
  params,
}: {
  params?: {
    search?: string;
    limit?: number;
    offset?: number;
  };
} = {}): Promise<SiteListResponse> => {
  return api.get('/depistage/sites/', { params });
};

export const getSitesQueryOptions = (params?: {
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  return queryOptions({
    queryKey: ['sites', params],
    // Si `limit` est fourni sans `offset`, on suit les pages suivantes plutôt
    // que de tronquer la liste en silence (sélecteurs de site).
    queryFn: () =>
      params?.limit && params.offset === undefined
        ? fetchAllPages(
            ({ limit, offset }) =>
              getSites({ params: { ...params, limit, offset } }),
            params.limit,
          ).then((r) => r as SiteListResponse)
        : getSites({ params }),
  });
};

type UseSitesOptions = {
  params?: {
    search?: string;
    limit?: number;
    offset?: number;
  };
};

export const useSites = ({ params }: UseSitesOptions = {}) => {
  return useQuery(getSitesQueryOptions(params));
};
