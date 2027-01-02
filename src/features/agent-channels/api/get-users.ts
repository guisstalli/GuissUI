// Même adresse que la feature admin, déclarée ici : pas d'import entre features.
import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

type CompteApi = {
  id: number;
  email: string;
  user_profile?: { first_name?: string; last_name?: string } | null;
};
export type Compte = { id: number; email: string; nom: string };

const getComptes = async (): Promise<Compte[]> => {
  const { results } = await fetchAllPages<CompteApi>(
    ({ limit, offset }) =>
      api.get('/users/', {
        params: { limit, offset, is_active: true },
        silentErrors: true,
      }),
    100,
  );
  return results.map(({ id, email, user_profile }) => ({
    id,
    email,
    nom:
      [user_profile?.first_name, user_profile?.last_name]
        .filter(Boolean)
        .join(' ') || email,
  }));
};

export const getComptesQueryOptions = () =>
  queryOptions({
    queryKey: ['agent-channel-user-options'],
    queryFn: getComptes,
  });

export const useComptes = () => useQuery(getComptesQueryOptions());
