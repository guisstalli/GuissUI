import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

type Filtres = {
  direction: 'in' | 'out';
  status: string;
  /** AAAA-MM-JJ */
  date_from: string;
};

/** Messages des canaux de l'assistant : leur nombre, sans leur contenu. */
export const getNombreMessagesQueryOptions = (filtres: Filtres) =>
  queryOptions({
    queryKey: ['agent-channel-messages', 'nombre', filtres],
    queryFn: async () => {
      const { count } = await api.get<{ count: number }>(
        '/agent-channels/messages/',
        { params: { ...filtres, limit: 1 } },
      );
      return count;
    },
  });

export const useNombreMessages = (filtres: Filtres) =>
  useQuery(getNombreMessagesQueryOptions(filtres));
