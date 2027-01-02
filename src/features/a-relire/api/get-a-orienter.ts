import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import { pageAOrienterSchema, type PageAOrienter } from '../types/schemas';
import { debutQuatreSemaines } from '../utils/examen';

/** Maximum rendu par l'API en une fois. */
const LIMITE = 200;

/** GET /analytics/a-orienter/ : une ligne par personne, la pire vue d'abord. */
export const getAOrienter = async (dateDebut: string): Promise<PageAOrienter> =>
  pageAOrienterSchema.parse(
    await api.get('/analytics/a-orienter/', {
      params: { date_debut: dateDebut, limit: LIMITE },
      silentErrors: true,
    }),
  );

export const getAOrienterQueryOptions = (dateDebut = debutQuatreSemaines()) =>
  queryOptions({
    queryKey: ['a-relire', 'a-orienter', dateDebut],
    queryFn: () => getAOrienter(dateDebut),
    staleTime: 60_000,
  });

export const useAOrienter = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({ ...getAOrienterQueryOptions(), enabled });
