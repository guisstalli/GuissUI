import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';

import type { Compte } from '../types/schemas';

/**
 * Tous les comptes, désactivés compris. Même clé et même forme que
 * `features/admin/api/get-users` : les deux écrans partagent le cache.
 */
export const getComptesQueryOptions = () =>
  queryOptions<PageEnvelope<Compte>>({
    queryKey: ['users', 'tous'],
    queryFn: () =>
      fetchAllPages<Compte>(
        (page) => api.get('/users/', { params: page }),
        100,
      ),
  });

/** `actif` : à couper quand la personne ne lit pas la liste des comptes. */
export const useComptes = ({ actif = true }: { actif?: boolean } = {}) =>
  useQuery({ ...getComptesQueryOptions(), enabled: actif });
