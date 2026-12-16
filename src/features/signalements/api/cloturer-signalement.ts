import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import { signalementSchema, type Signalement } from '../types/schemas';

export type ActionCloture = 'traiter' | 'annuler';

const cloturer = async ({
  signalementId,
  action,
}: {
  signalementId: number;
  action: ActionCloture;
}): Promise<Signalement> =>
  signalementSchema.parse(
    await api.post(`/signalements/${signalementId}/${action}/`, undefined, {
      silentErrors: true,
      silentForbidden: true,
    }),
  );

const REUSSITE: Record<ActionCloture, string> = {
  traiter: 'Signalement marqué comme traité.',
  annuler: 'Signalement annulé.',
};

/**
 * Traiter (le destinataire) ou annuler (l'auteur). Le serveur tranche le droit
 * et l'état : 403 si ce n'est pas le vôtre, 409 si déjà clos. On relaie son
 * message, et on recharge la liste pour montrer l'état réel.
 */
export const useCloturerSignalement = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: cloturer,
    onSuccess: (_s, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['signalements'] });
      addNotification({
        type: 'success',
        title: 'Signalement mis à jour',
        message: REUSSITE[action],
      });
    },
    onError: (erreur) => {
      queryClient.invalidateQueries({ queryKey: ['signalements'] });
      addNotification({
        type: 'error',
        title: 'Signalement inchangé',
        message:
          erreur instanceof Error && erreur.message
            ? erreur.message
            : "L'action n'a pas pu être enregistrée.",
      });
    },
  });
};
