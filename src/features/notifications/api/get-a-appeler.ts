import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ListeAAppeler } from '../types/centre';

/** Plafond du serveur : la liste s'imprime en entier, elle n'est pas paginée. */
export const LIMITE_A_APPELER = 200;

/** Deux personnes peuvent se partager la liste : la rafraîchir souvent. */
const RAFRAICHIR_MS = 60_000;

const getAAppeler = (): Promise<ListeAAppeler> =>
  api.get<ListeAAppeler>('/notifications/a-appeler/', {
    params: { limit: LIMITE_A_APPELER },
    silentErrors: true,
  });

export const getAAppelerQueryOptions = () =>
  queryOptions({
    queryKey: ['notifications', 'a-appeler'],
    queryFn: getAAppeler,
    refetchInterval: RAFRAICHIR_MS,
  });

export const useAAppeler = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({ ...getAAppelerQueryOptions(), enabled });
