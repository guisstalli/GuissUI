import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

/** Types d'objet lus, tels que le serveur les nomme. */
export const READ_OBJECT_TYPES = [
  'patient',
  'examen_adult',
  'examen_child',
  'driver',
] as const;
export const readObjectTypeSchema = z.enum(READ_OBJECT_TYPES);
export type ReadObjectType = z.infer<typeof readObjectTypeSchema>;

export const READ_OBJECT_LABELS: Record<ReadObjectType, string> = {
  patient: 'Dossier patient',
  examen_adult: 'Examen adulte',
  examen_child: 'Examen enfant',
  driver: 'Conducteur',
};

/**
 * Une lecture. L'identité du patient y figure (décisions P14/P24) : la ligne
 * elle-même ne porte aucune donnée clinique. Le rôle est celui du lecteur AU
 * MOMENT de la lecture, pas son rôle actuel.
 */
export const readLogEntrySchema = z.object({
  id: z.number(),
  created_at: z.string(),
  user_id: z.number().nullable(),
  user_email: z.string(),
  role: z.string(),
  object_type: z.string(),
  object_id: z.number(),
  patient_id: z.number().nullable(),
  patient_nom: z.string().nullable(),
  patient_prenom: z.string().nullable(),
});
export type ReadLogEntry = z.infer<typeof readLogEntrySchema>;

const pageSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(readLogEntrySchema),
});
export type ReadLogPage = z.infer<typeof pageSchema>;

export type ReadLogParams = {
  limit?: number;
  offset?: number;
  user_id?: number;
  object_type?: ReadObjectType;
  object_id?: number;
  /** ISO 8601 — borne basse incluse. */
  date_from?: string;
  /** ISO 8601 — borne haute incluse. */
  date_to?: string;
};

/** GET /logs/reads/ — ADMIN et SUPERUSER (capacité logs.reads.view). */
export const getReadLog = async (
  params: ReadLogParams = {},
): Promise<ReadLogPage> =>
  pageSchema.parse(await api.get('/logs/reads/', { params }));

export const getReadLogQueryOptions = (params: ReadLogParams = {}) =>
  queryOptions({
    queryKey: ['read-log', params],
    queryFn: () => getReadLog(params),
  });

export const useReadLog = (params: ReadLogParams = {}) =>
  useQuery(getReadLogQueryOptions(params));
