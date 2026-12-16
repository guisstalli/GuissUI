import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { z } from 'zod';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

/**
 * Rappel des accidents de la fiche du conducteur à un examen, et confirmation
 * « rien n'a changé ». Les accidents ne se saisissent plus ici (décision Q5) :
 * ils vivent dans la fiche, l'examen les relit et les fait confirmer.
 */
export const AccidentsConfirmationSchema = z.object({
  accidents: z.object({
    nombre_accidents: z.number().nullable().optional(),
    date_dernier_accident: z.string().nullable().optional(),
    tranche_horaire: z.string().nullable().optional(),
    corporel_dommage: z.boolean().nullable().optional(),
    corporel_dommage_type: z.string().nullable().optional(),
    materiel_dommage: z.boolean().nullable().optional(),
    materiel_dommage_type: z.string().nullable().optional(),
    accidents_confirmes_le: z.string().nullable().optional(),
  }),
  confirme_a_cet_examen: z.boolean(),
  confirme_le: z.string().nullable(),
  confirme_par: z.number().nullable(),
});

export type AccidentsConfirmation = z.infer<typeof AccidentsConfirmationSchema>;

const url = (examId: number) =>
  `/conducteurs/exams/${examId}/accidents-confirmation/`;

export const getAccidentsConfirmationQueryOptions = (examId: number) =>
  queryOptions({
    queryKey: ['accidents-confirmation', examId],
    queryFn: () => api.get<AccidentsConfirmation>(url(examId)),
    enabled: !!examId,
  });

export const useAccidentsConfirmation = (examId: number) =>
  useQuery(getAccidentsConfirmationQueryOptions(examId));

export const useConfirmAccidents = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: (examId: number) =>
      api.post<AccidentsConfirmation>(url(examId)),
    onSuccess: (data, examId) => {
      queryClient.setQueryData(
        getAccidentsConfirmationQueryOptions(examId).queryKey,
        data,
      );
      addNotification({
        type: 'success',
        title: 'Accidents confirmés',
        message: 'Rien n’a changé depuis la dernière visite.',
      });
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de confirmer les accidents.',
      });
    },
  });
};
