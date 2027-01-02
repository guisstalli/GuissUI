import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type { DriverAccidents, DriverAccidentsInput } from '../types/accidents';

/**
 * Accidents portés par la fiche du conducteur (décision Q5) : une seule source
 * d'écriture, que les examens rappellent et font confirmer. Cette route, et non
 * la modification du permis, remet aussi la conclusion « à valider ».
 */
export const updateDriverAccidents = ({
  driverId,
  data,
}: {
  driverId: number;
  data: Partial<DriverAccidentsInput>;
}): Promise<DriverAccidents> =>
  api.patch(`/conducteurs/${driverId}/accidents/`, data);

/** Correction depuis l'étape « Conduite » d'un examen. */
export const useUpdateDriverAccidents = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: updateDriverAccidents,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['accidents-confirmation'] });
      addNotification({
        type: 'success',
        title: 'Accidents enregistrés',
        message: 'La fiche du conducteur est à jour.',
      });
      onSuccess?.();
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible d'enregistrer les accidents.",
      });
    },
  });
};
