import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import {
  signalementSchema,
  type Profil,
  type Signalement,
  type TypeExamen,
} from '../types/schemas';

export type CreateSignalementInput = {
  type_examen: TypeExamen;
  examen_id: number;
  profil_destinataire: Profil;
  message: string;
  /** Clé de la famille d'anomalie d'origine, si l'écran part d'un constat. */
  constat?: string;
};

export const createSignalement = async (
  input: CreateSignalementInput,
): Promise<Signalement> =>
  signalementSchema.parse(
    // Le 403 « vous ne signalez que vos examens » porte son propre texte : sans
    // `silentForbidden`, le client le remplacerait par un « Accès refusé » générique.
    await api.post('/signalements/create/', input, {
      silentErrors: true,
      silentForbidden: true,
    }),
  );

/** Message du serveur quand il en donne un (403 « vos examens seulement », 404). */
const messageDeRefus = (erreur: unknown): string => {
  if (erreur instanceof Error && erreur.message) return erreur.message;
  return "Le signalement n'a pas pu être envoyé.";
};

export const useCreateSignalement = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: createSignalement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['signalements'] });
      addNotification({
        type: 'success',
        title: 'Signalement envoyé',
        message: 'Le destinataire le retrouve dans ses notifications.',
      });
      onSuccess?.();
    },
    onError: (erreur) => {
      addNotification({
        type: 'error',
        title: 'Signalement non envoyé',
        message: messageDeRefus(erreur),
      });
    },
  });
};
