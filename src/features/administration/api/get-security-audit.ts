import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { DjangoPaginatedResponse } from '@/types/api';

import type { SecurityAuditEvent } from '../types/schemas';

export type SecurityAuditParams = {
  limit?: number;
  offset?: number;
  event?: string;
  user_id?: number;
  /** ISO 8601, borne basse incluse. */
  date_from?: string;
  /** ISO 8601, borne haute incluse. */
  date_to?: string;
};

export const getSecurityAudit = (
  params: SecurityAuditParams = {},
): Promise<DjangoPaginatedResponse<SecurityAuditEvent>> =>
  api.get('/users/security-audit/', { params });

/** Nombre d'événements seulement, pour la vue d'ensemble. */
export const getNombreEvenementsQueryOptions = (params: SecurityAuditParams) =>
  queryOptions({
    queryKey: ['security-audit', 'nombre', params],
    queryFn: async () =>
      (await getSecurityAudit({ ...params, limit: 1 })).count,
  });

export const useNombreEvenements = (params: SecurityAuditParams) =>
  useQuery(getNombreEvenementsQueryOptions(params));

/** Lectures de dossiers : elles ont leur propre journal. */
const LECTURES = [
  'PATIENT_READ',
  'PATIENT_SEARCH',
  'EXAMEN_READ',
  'REPORT_READ',
];

const PAR_REQUETE = 200;
const LIGNES_VOULUES = 20;
const REQUETES_MAX = 5;

type Tranche = { evenements: SecurityAuditEvent[]; suite: number | null };

/**
 * Une tranche du journal, lectures ôtées. L'API ne sait pas exclure un type :
 * on avance jusqu'à avoir de quoi remplir l'écran, sans dépasser quelques
 * requêtes ; « Voir la suite » reprend là où l'on s'est arrêté.
 */
export const getTrancheSecurite = async (
  filtres: SecurityAuditParams,
  depart: number,
): Promise<Tranche> => {
  const evenements: SecurityAuditEvent[] = [];
  let suite: number | null = depart;
  for (let n = 0; n < REQUETES_MAX && suite !== null; n += 1) {
    const offset: number = suite;
    const page = await getSecurityAudit({
      ...filtres,
      limit: PAR_REQUETE,
      offset,
    });
    evenements.push(
      ...page.results.filter(({ event }) => !LECTURES.includes(event)),
    );
    suite = page.next ? offset + page.results.length : null;
    if (evenements.length >= LIGNES_VOULUES) break;
  }
  return { evenements, suite };
};

export const useSecurite = (filtres: SecurityAuditParams) =>
  useInfiniteQuery(
    infiniteQueryOptions({
      queryKey: ['security-audit', 'suite', filtres],
      queryFn: ({ pageParam }) => getTrancheSecurite(filtres, pageParam),
      initialPageParam: 0,
      getNextPageParam: ({ suite }) => suite,
    }),
  );
