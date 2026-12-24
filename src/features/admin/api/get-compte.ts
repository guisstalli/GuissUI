import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import { FicheCompteSchema, type FicheCompte } from '../types/compte';

export const getCompte = async (id: number): Promise<FicheCompte> =>
  FicheCompteSchema.parse(await api.get(`/users/${id}/compte/`));

// Sous la clé `users` : modifier un compte rafraîchit la liste et la fiche.
export const getCompteQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['users', 'compte', id],
    queryFn: () => getCompte(id),
  });

export const useCompte = (id: number) => useQuery(getCompteQueryOptions(id));
