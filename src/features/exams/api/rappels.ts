import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type { TypeExamen } from './valider-conclusion';

const RappelSchema = z.object({
  code: z.string(),
  libelle: z.string(),
  gravite: z.string().optional(),
  reponse: z.enum(['confirme', 'ecarte']).nullable(),
  motif: z.string().nullable(),
});
export type Rappel = z.infer<typeof RappelSchema>;

const RappelsSchema = z.object({ rappels: z.array(RappelSchema) });

const url = (type: TypeExamen, examId: number) =>
  `/analytics/rappels/${type}/${examId}/`;

/**
 * Rappels de conclusion d'un examen, calculés par l'API sur les mesures
 * ENREGISTRÉES ; aucun dès qu'un diagnostic est enregistré. `version` change à
 * chaque écriture de l'examen : les rappels se relisent alors.
 */
export const getRappelsQueryOptions = (
  type: TypeExamen,
  examId: number,
  version?: string,
) =>
  queryOptions({
    queryKey: ['rappels', type, examId, version] as const,
    queryFn: async (): Promise<Rappel[]> =>
      RappelsSchema.parse(await api.get(url(type, examId))).rappels,
    retry: false,
  });

export const useRappels = ({
  type,
  examId,
  version,
  enabled,
}: {
  type: TypeExamen;
  examId: number;
  version?: string;
  enabled: boolean;
}) =>
  useQuery({
    ...getRappelsQueryOptions(type, examId, version),
    enabled: enabled && examId > 0,
  });

interface ReponseRappel {
  type: TypeExamen;
  examId: number;
  code: string;
  decision: 'confirme' | 'ecarte';
  /** Exigé par l'API pour un rappel écarté. */
  motif?: string;
}

export const repondreRappel = ({
  type,
  examId,
  ...reponse
}: ReponseRappel): Promise<unknown> => api.post(url(type, examId), reponse);

export const useRepondreRappel = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: repondreRappel,
    onSuccess: (_data, { type, examId }) =>
      queryClient.invalidateQueries({ queryKey: ['rappels', type, examId] }),
    onError: () =>
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "La réponse au rappel n'a pas été enregistrée. Réessayez.",
      }),
  });
};
