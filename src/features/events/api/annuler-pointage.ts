import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

export const MOTIF_ANNULATION_MAX = 500;

/**
 * Annule le pointage d'une personne pointée par erreur : elle redevient
 * « inscrite ». Le serveur ne l'accepte que tant que l'examen ouvert par le
 * pointage est vide, exige un motif et le consigne au journal d'audit. Un refus
 * (examen déjà rempli, événement clos) est annoncé par le client API avec le
 * message du serveur.
 */
export const useAnnulerPointage = (
  eventId: number,
  { onSuccess }: { onSuccess?: () => void } = {},
) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: ({
      inscriptionId,
      motif,
    }: {
      inscriptionId: number;
      motif: string;
    }) =>
      api.post(
        `/events/${eventId}/inscriptions/${inscriptionId}/annuler-pointage/`,
        { motif: motif.trim() },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['events', eventId, 'inscriptions'],
      });
      queryClient.invalidateQueries({ queryKey: ['events', eventId, 'stats'] });
      addNotification({
        type: 'success',
        title: 'Pointage annulé',
        message: 'La personne est de nouveau inscrite.',
      });
      onSuccess?.();
    },
  });
};
