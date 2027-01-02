import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Arbitrage, StatutArbitrage } from '../types/types';

type FiltresArbitrage = {
  statut?: StatutArbitrage;
  jour?: string;
};

const construireUrl = (filtres: FiltresArbitrage) => {
  const params = new URLSearchParams();
  if (filtres.statut) params.set('statut', filtres.statut);
  if (filtres.jour) params.set('jour', filtres.jour);
  const chaine = params.toString();
  return chaine ? `/analytics/arbitrages/?${chaine}` : '/analytics/arbitrages/';
};

export const getArbitrages = (
  filtres: FiltresArbitrage,
  { silencieux = false }: { silencieux?: boolean } = {},
): Promise<Arbitrage[]> =>
  api.get<Arbitrage[]>(construireUrl(filtres), {
    silentErrors: silencieux,
    silentForbidden: silencieux,
  });

export const getArbitragesQueryOptions = (filtres: FiltresArbitrage) =>
  queryOptions({
    queryKey: ['qualite', 'arbitrages', filtres],
    queryFn: () => getArbitrages(filtres),
  });

export const useArbitrages = (filtres: FiltresArbitrage = {}) =>
  useQuery(getArbitragesQueryOptions(filtres));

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
        return (await getArbitrages({}, { silencieux: true })).length;
      } catch (erreur) {
        if ((erreur as { status?: number }).status === 403) return null;
        throw erreur;
      }
    },
    staleTime: 60_000,
    enabled,
  });
