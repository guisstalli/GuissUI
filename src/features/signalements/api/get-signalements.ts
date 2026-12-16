import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import {
  pageSignalementsSchema,
  type Signalement,
  type Statut,
  type TypeExamen,
} from '../types/schemas';

export type Sens = 'recus' | 'emis';

export type SignalementsParams = {
  sens?: Sens;
  statut?: Statut;
  limit?: number;
  offset?: number;
};

export type PageSignalements = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Signalement[];
};

/** GET /signalements/ — chacun ne lit que ce qui lui est adressé ou qu'il a émis. */
export const getSignalements = async (
  params: SignalementsParams = {},
): Promise<PageSignalements> =>
  pageSignalementsSchema.parse(await api.get('/signalements/', { params }));

export const getSignalementsQueryOptions = (params: SignalementsParams = {}) =>
  queryOptions({
    queryKey: ['signalements', params],
    queryFn: () => getSignalements(params),
  });

export const useSignalements = (params: SignalementsParams = {}) =>
  useQuery(getSignalementsQueryOptions(params));

/** Plafond du serveur : au-delà, on ne verrait pas plus d'une page. */
const MAX_PAR_PAGE = 50;

/**
 * Signalements OUVERTS qui concernent un examen, parmi ceux que je vois.
 *
 * Le serveur ne filtre pas par examen : on lit les ouverts reçus et émis (une
 * page chacun) et on retient ceux de l'examen. Un signalement adressé à
 * quelqu'un d'autre et émis par un tiers n'est pas visible ici, et c'est voulu.
 */
export const getSignalementsExamen = async (
  typeExamen: TypeExamen,
  examenId: number,
): Promise<Signalement[]> => {
  const [recus, emis] = await Promise.all(
    (['recus', 'emis'] as const).map((sens) =>
      getSignalements({ sens, statut: 'ouvert', limit: MAX_PAR_PAGE }),
    ),
  );
  const vus = new Map<number, Signalement>();
  for (const s of [...recus.results, ...emis.results]) {
    if (s.type_examen === typeExamen && s.examen_id === examenId) {
      vus.set(s.id, s);
    }
  }
  return [...vus.values()].sort((a, b) => b.created.localeCompare(a.created));
};

export const useSignalementsExamen = (
  typeExamen: TypeExamen,
  examenId: number,
  { enabled = true }: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: ['signalements', 'examen', typeExamen, examenId],
    queryFn: () => getSignalementsExamen(typeExamen, examenId),
    enabled: enabled && examenId > 0,
  });
