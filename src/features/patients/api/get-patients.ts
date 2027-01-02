import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type {
  PaginatedPatientsResponse,
  PatientsQueryParams,
} from '../types/types';

/**
 * Récupère la liste paginée des patients
 */
export const getPatients = (
  params?: PatientsQueryParams,
): Promise<PaginatedPatientsResponse> => {
  return api.get<PaginatedPatientsResponse>('/depistage/patients/', {
    params,
  });
};

/**
 * Query options pour la liste des patients
 */
export const getPatientsQueryOptions = (params?: PatientsQueryParams) => {
  return queryOptions({
    queryKey: ['patients', params],
    queryFn: () => getPatients(params),
  });
};

type UsePatientsOptions = {
  params?: PatientsQueryParams;
  enabled?: boolean;
};

/**
 * Hook React Query pour récupérer la liste des patients
 */
export const usePatients = ({
  params,
  enabled = true,
}: UsePatientsOptions = {}) => {
  return useQuery({
    ...getPatientsQueryOptions(params),
    enabled,
  });
};

/**
 * Corbeille : les patients supprimés, conducteurs compris.
 */
type ParametresPage = Pick<PatientsQueryParams, 'limit' | 'offset'>;

export const getDeletedPatients = (
  params?: ParametresPage,
): Promise<PaginatedPatientsResponse> => {
  return api.get<PaginatedPatientsResponse>('/depistage/patients/deleted/', {
    params,
  });
};

export const getDeletedPatientsQueryOptions = (params?: ParametresPage) => {
  return queryOptions({
    queryKey: ['patients', 'deleted', params],
    queryFn: () => getDeletedPatients(params),
  });
};

export const useDeletedPatients = (params?: ParametresPage) =>
  useQuery(getDeletedPatientsQueryOptions(params));
