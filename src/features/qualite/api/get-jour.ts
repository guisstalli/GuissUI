import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { siteDuJourSchema, type SiteDuJour } from '../types/types';

const reponseSchema = z.object({ sites: z.array(siteDuJourSchema) });

/** Examens et anomalies du jour, par site. Aucun identifiant de patient. */
export const getJour = async (): Promise<SiteDuJour[]> =>
  reponseSchema.parse(
    await api.get('/analytics/qualite/jour/', {
      silentErrors: true,
      silentForbidden: true,
    }),
  ).sites;

export const getJourQueryOptions = () =>
  queryOptions({
    queryKey: ['qualite', 'jour'],
    queryFn: getJour,
    refetchInterval: 60_000,
  });

export const useJour = () => useQuery(getJourQueryOptions());
