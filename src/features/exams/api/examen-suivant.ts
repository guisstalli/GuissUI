import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import type { TypeExamen } from './valider-conclusion';

const ExamenARelireSchema = z.object({
  type_examen: z.enum(['adulte', 'enfant']),
  examen_id: z.number(),
  patient_nom: z.string(),
  patient_prenom: z.string(),
});
export type ExamenARelire = z.infer<typeof ExamenARelireSchema>;

/** Deux lignes suffisent : le premier examen à relire, ou le second si c'est celui-ci. */
const getExamenSuivantQueryOptions = () =>
  queryOptions({
    queryKey: ['a-relire', { limit: 2 }, 'suivant'] as const,
    queryFn: async (): Promise<ExamenARelire[]> =>
      z.object({ results: z.array(ExamenARelireSchema) }).parse(
        await api.get('/analytics/a-relire/', {
          params: { limit: 2 },
          silentErrors: true,
        }),
      ).results,
    retry: false,
  });

/** Prochain examen à relire par le médecin, hors celui qui est ouvert. */
export const useExamenSuivant = ({
  type,
  examId,
  enabled,
}: {
  type: TypeExamen;
  examId: number;
  enabled: boolean;
}) =>
  useQuery({
    ...getExamenSuivantQueryOptions(),
    enabled,
    select: (examens) =>
      examens.find((e) => e.type_examen !== type || e.examen_id !== examId),
  });
