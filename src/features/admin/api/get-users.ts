import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';

import type { UserListItem } from '../types/schemas';

/**
 * Tous les comptes, désactivés compris. L'API ne cherche que l'adresse exacte :
 * l'écran charge la liste (quelques dizaines de comptes) et cherche lui-même.
 */
export const getUsers = (): Promise<PageEnvelope<UserListItem>> =>
  fetchAllPages((page) => api.get('/users/', { params: page }), 100);

export const getUsersQueryOptions = () =>
  queryOptions({ queryKey: ['users', 'tous'], queryFn: getUsers });

export const useUsers = () => useQuery(getUsersQueryOptions());
