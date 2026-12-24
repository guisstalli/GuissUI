import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/**
 * Annulation d'une inscription par le lien remis au visiteur.
 * Jamais appelée au chargement : ouvrir un lien ne doit rien annuler.
 */
export const cancelRegistrationPublic = (
  token: string,
): Promise<{ statut: string }> =>
  api.post(
    `/events/public/inscription/annuler/${encodeURIComponent(token)}/`,
    {},
    { silentErrors: true },
  );

export const useCancelRegistrationPublic = (token: string) =>
  useMutation({ mutationFn: () => cancelRegistrationPublic(token) });
