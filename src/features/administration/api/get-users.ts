// Liste minimale d'utilisateurs pour le sélecteur de membres (pas d'import
// cross-feature : même endpoint que la feature admin, déclaration locale
// volontairement dupliquée, comme dans agent-channels).
import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';

export type UserOption = { id: number; email: string; role: string };
type PaginatedUserOptions = { count: number; results: UserOption[] };

export const getUserOptionsQueryOptions = () =>
  queryOptions<PaginatedUserOptions>({
    queryKey: ['administration-user-options'],
    queryFn: () =>
      fetchAllPages<UserOption>(
        ({ limit, offset }) =>
          api.get('/users/', { params: { limit, offset, is_active: true } }),
        200,
      ),
  });

export const useUserOptions = () => useQuery(getUserOptionsQueryOptions());
