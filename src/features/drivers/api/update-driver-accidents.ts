import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type { DriverAccidents, DriverAccidentsInput } from '../types/accidents';

const updateDriverAccidents = ({
  driverId,
  data,
}: {
  driverId: number;
  data: DriverAccidentsInput;
}): Promise<DriverAccidents> =>
  api.patch(`/conducteurs/${driverId}/accidents/`, data);

/**
 * Accidents portés par la fiche du conducteur (décision Q5) : une seule source
 * d'écriture. Les examens les rappellent et les font confirmer, ils ne les
 * saisissent plus.
 */
export const useUpdateDriverAccidents = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: updateDriverAccidents,
    onSuccess: (_data, { driverId }) => {
      queryClient.invalidateQueries({ queryKey: ['drivers', driverId] });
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
