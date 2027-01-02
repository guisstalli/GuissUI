import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { rappelSchema, type Rappel } from '../types/types';

const reponseSchema = z.object({ rappels: z.array(rappelSchema) });

/** Rappels de conclusion : combien sont émis, confirmés, écartés. */
export const getRappels = async (): Promise<Rappel[]> =>
  reponseSchema.parse(
    await api.get('/analytics/rappels/statistiques/', {
      silentErrors: true,
      silentForbidden: true,
    }),
  ).rappels;

export const getRappelsQueryOptions = () =>
  queryOptions({ queryKey: ['qualite', 'rappels'], queryFn: getRappels });

export const useRappels = () => useQuery(getRappelsQueryOptions());
