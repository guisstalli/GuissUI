import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { SemaineDisponibilites } from '../types/schemas';

/** Les sept jours à partir de `debut`, et la première heure libre à venir. */
export const getSemaineDisponibilites = (
  debut: string,
): Promise<SemaineDisponibilites> =>
  api.get('/rendez-vous/disponibilites/semaine/', {
    params: { debut },
    silentErrors: true,
  });

export const useSemaineDisponibilites = (debut: string) =>
  useQuery({
    queryKey: ['rdv', 'disponibilites', 'semaine', debut],
    queryFn: () => getSemaineDisponibilites(debut),
    staleTime: 30_000,
  });
