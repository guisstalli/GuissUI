import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EnvoisPagines } from '../types/centre';

export type GetEnvoisParams = {
  type?: string;
  statut?: string;
  limit: number;
  offset: number;
};

const getEnvois = (params: GetEnvoisParams): Promise<EnvoisPagines> =>
  api.get<EnvoisPagines>('/notifications/envois/', {
    params: {
      ...params,
      type: params.type || undefined,
      statut: params.statut || undefined,
    },
    silentErrors: true,
  });

export const getEnvoisQueryOptions = (params: GetEnvoisParams) =>
  queryOptions({
    queryKey: ['notifications', 'envois', params],
    queryFn: () => getEnvois(params),
    placeholderData: keepPreviousData,
  });

export const useEnvois = (params: GetEnvoisParams) =>
  useQuery(getEnvoisQueryOptions(params));
