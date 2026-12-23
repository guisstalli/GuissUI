import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Personne } from '../types/regles';

const getPersonnes = (q: string): Promise<Personne[]> =>
  api.get<Personne[]>('/notifications/personnes/', {
    params: { q },
    silentErrors: true,
  });

export const getPersonnesQueryOptions = (q: string) =>
  queryOptions({
    queryKey: ['regles-notifications', 'personnes', q],
    queryFn: () => getPersonnes(q),
    // La liste ne doit pas disparaître sous le doigt entre deux lettres.
    placeholderData: keepPreviousData,
  });

export const usePersonnes = (q: string) =>
  useQuery(getPersonnesQueryOptions(q));
