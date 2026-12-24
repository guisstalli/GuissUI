import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';

type Site = { id: number; libelle: string };

export const getSitesPossiblesQueryOptions = () =>
  queryOptions({
    queryKey: ['sites', 'choix-compte'],
    queryFn: () =>
      fetchAllPages(
        (params) =>
          api.get<PageEnvelope<Site>>('/depistage/sites/', { params }),
        100,
      ),
  });

export const getSitesDuCompteQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['users', 'sites', id],
    queryFn: () => api.get<{ site_ids: number[] }>(`/users/${id}/sites/`),
  });

export const useSitesPossibles = () =>
  useQuery(getSitesPossiblesQueryOptions());

export const useSitesDuCompte = (id: number) =>
  useQuery(getSitesDuCompteQueryOptions(id));

export const useSetSitesDuCompte = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, siteIds }: { id: number; siteIds: number[] }) =>
      api.put(`/users/${id}/sites/`, { site_ids: siteIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
    },
  });
};
