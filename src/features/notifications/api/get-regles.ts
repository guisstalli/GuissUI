import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ReglesNotifications } from '../types/regles';

const getRegles = (): Promise<ReglesNotifications> =>
  api.get<ReglesNotifications>('/notifications/regles/', {
    silentErrors: true,
  });

/**
 * Clé HORS du préfixe `notifications` : la socket invalide ce préfixe à chaque
 * notification reçue, ce qui rechargerait les réglages pendant la saisie.
 */
export const getReglesQueryOptions = () =>
  queryOptions({
    queryKey: ['regles-notifications'],
    queryFn: getRegles,
  });

export const useRegles = () => useQuery(getReglesQueryOptions());
