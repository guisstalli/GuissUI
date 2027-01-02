import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import type { TypeExamen } from './valider-conclusion';

const nombre = z.coerce.number().nullish();
const OeilSchema = z.object({ sphere: nombre, cylindre: nombre, axe: nombre });

/** Réfraction du jour : chaque valeur non prescrite y est remplacée par la mesure. */
const OrdonnancePrefillSchema = z.object({
  od: OeilSchema,
  og: OeilSchema,
  addition_od: nombre,
  addition_og: nombre,
  dp: nombre,
  dp_loin: nombre,
});
export type OrdonnancePrefill = z.infer<typeof OrdonnancePrefillSchema>;

const SEGMENT: Record<TypeExamen, string> = {
  adulte: 'adultes',
  enfant: 'enfants',
};

export const getOrdonnancePrefillQueryOptions = (
  type: TypeExamen,
  examId: number,
) =>
  queryOptions({
    queryKey: ['ordonnance-prefill', type, examId] as const,
    queryFn: async (): Promise<OrdonnancePrefill> =>
      OrdonnancePrefillSchema.parse(
        await api.get(
          `/depistage/examens/${SEGMENT[type]}/${examId}/ordonnance/prefill/`,
          { silentErrors: true },
        ),
      ),
    // La réfraction a pu changer depuis la dernière lecture.
    staleTime: 0,
    retry: false,
  });
