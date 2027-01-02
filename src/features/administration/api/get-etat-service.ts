import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

const SILENCE = { silentErrors: true };

/** L'API répond-elle ? Un silence est une réponse : « non ». */
export const getApiRepondQueryOptions = () =>
  queryOptions<boolean>({
    queryKey: ['etat-service', 'api'],
    queryFn: async () => {
      try {
        await api.get('/health/', SILENCE);
        return true;
      } catch {
        return false;
      }
    },
  });

/** Base et Redis, ensemble : l'API rend 503 si l'un des deux ne répond pas. */
export const getBaseRepondQueryOptions = () =>
  queryOptions<boolean>({
    queryKey: ['etat-service', 'base'],
    queryFn: async () => {
      try {
        await api.get('/health/ready/', SILENCE);
        return true;
      } catch (erreur) {
        if ((erreur as { status?: number }).status === 503) return false;
        throw erreur;
      }
    },
  });

export const useApiRepond = () => useQuery(getApiRepondQueryOptions());
export const useBaseRepond = () => useQuery(getBaseRepondQueryOptions());
