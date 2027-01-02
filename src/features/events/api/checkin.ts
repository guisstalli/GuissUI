import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Inscription } from '../types/inscription';

/** Pointe une personne arrivée, par son numéro d'inscription. */
export const usePointer = (
  eventId: number,
  { onSuccess }: { onSuccess?: () => void } = {},
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ numero_inscription }: Inscription) =>
      api.post(
        `/events/${eventId}/checkin/`,
        { numero_inscription },
        // Le refus s'écrit dans la page, à côté de la liste.
        { silentErrors: true },
      ),
    onSuccess: () => onSuccess?.(),
    // Même après un refus : la personne a pu être pointée d'un autre poste.
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ['events', eventId], exact: false }),
  });
};
