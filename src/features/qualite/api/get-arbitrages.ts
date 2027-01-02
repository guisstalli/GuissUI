import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Arbitrage } from '../types/types';

/**
 * Sans paramètre, le serveur ne rend que ce qui attend ; `statut` vide les rend
 * toutes, tranchées comprises.
 */
const getArbitrages = ({ toutes }: { toutes: boolean }) =>
  api.get<Arbitrage[]>(`/analytics/arbitrages/${toutes ? '?statut=' : ''}`, {
    silentErrors: true,
    silentForbidden: true,
  });

export const getArbitragesQueryOptions = () =>
  queryOptions({
    queryKey: ['qualite', 'arbitrages', 'toutes'],
    queryFn: () => getArbitrages({ toutes: true }),
  });

export const useArbitrages = () => useQuery(getArbitragesQueryOptions());

/**
 * Nombre de valeurs à trancher, pour le tableau de bord. `null` quand le
 * serveur ferme l'écran (il l'est en production) : rien à montrer, ce n'est pas
 * une panne.
 */
export const useNombreArbitrages = ({
  enabled = true,
}: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: ['qualite', 'arbitrages', 'nombre'],
    queryFn: async (): Promise<number | null> => {
      try {
        return (await getArbitrages({ toutes: false })).length;
      } catch (erreur) {
        if ((erreur as { status?: number }).status === 403) return null;
        throw erreur;
      }
    },
    staleTime: 60_000,
    enabled,
  });
