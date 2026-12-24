import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { RendezVousConfirmation } from '../types/schemas';

export interface NouveauCreneau {
  token: string;
  date: string;
  heure_debut: string;
}

/**
 * Déplace une demande encore en attente. La demande reste la MÊME : même
 * numéro, même lien d'annulation. Route publique, sans compte.
 */
export const changeRdvPublic = ({
  token,
  ...creneau
}: NouveauCreneau): Promise<RendezVousConfirmation> =>
  api.post(`/rendez-vous/changer/${token}/`, creneau, { silentErrors: true });

export const useChangeRdvPublic = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeRdvPublic,
    // Refus compris : l'heure a pu être prise entre-temps.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['rdv'] }),
  });
};
