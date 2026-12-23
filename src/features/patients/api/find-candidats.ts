import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

const candidatSchema = z.object({
  id: z.number(),
  numero_identifiant: z.string(),
  name: z.string(),
  last_name: z.string(),
  annee_naissance: z.number(),
  site: z.string().nullable(),
  examens: z.number(),
  force: z.enum(['forte', 'faible']),
  raisons: z.array(z.string()),
});

const candidatsSchema = z.object({ candidats: z.array(candidatSchema) });

export type Candidat = z.infer<typeof candidatSchema>;

export type RechercheCandidats = {
  name: string;
  last_name: string;
  annee_naissance: number;
  phone_number?: string;
};

/**
 * Fiches qui ressemblent à la personne en cours d'enregistrement.
 *
 * POST et non GET : l'identité saisie ne doit pas finir dans une URL ni dans
 * les journaux. L'avertissement est un confort : ni droit manquant, ni ancienne
 * API, ni limite atteinte ne doivent gêner la saisie, d'où le silence.
 */
export const findCandidats = async (
  recherche: RechercheCandidats,
): Promise<Candidat[]> =>
  candidatsSchema.parse(
    await api.post('/depistage/patients/candidats/', recherche, {
      silentErrors: true,
      silentForbidden: true,
    }),
  ).candidats;

/**
 * Clé hors de `['patients']` : chaque recherche est inscrite au journal d'audit,
 * l'invalidation qui suit une création ne doit pas la relancer.
 */
export const candidatsQueryOptions = (recherche: RechercheCandidats | null) =>
  queryOptions({
    queryKey: ['patient-candidats', recherche],
    queryFn: () => findCandidats(recherche as RechercheCandidats),
    enabled: recherche !== null,
    staleTime: 60_000,
    retry: false,
  });

export const useCandidats = (recherche: RechercheCandidats | null) =>
  useQuery(candidatsQueryOptions(recherche));
