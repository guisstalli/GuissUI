import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type { Arbitrage, DecisionArbitrage } from '../types/types';
import { annonceEchec } from '../utils/echec-ecriture';

type TrancherInput = { arbitrageId: number; decision: DecisionArbitrage };

const trancher = ({ arbitrageId, decision }: TrancherInput) =>
  api.post<Arbitrage>(
    `/analytics/arbitrages/${arbitrageId}/decision/`,
    { decision, commentaire: '' },
    { silentErrors: true },
  );

/**
 * Enregistre le choix du médecin. Seule `remplacee` écrit dans le dossier, et le
 * serveur refuse une seconde décision (409).
 */
export const useTrancherArbitrage = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: trancher,
    onSuccess: () =>
      addNotification({ type: 'success', title: 'Décision enregistrée' }),
    onError: (erreur) =>
      addNotification(
        annonceEchec(erreur, {
          titre: 'Décision non enregistrée',
          refus:
            (erreur as { status?: number }).status === 409
              ? 'Cette valeur a déjà été tranchée par quelqu’un d’autre.'
              : 'La valeur reste à trancher : rien n’a changé dans le dossier.',
          peutEtre: 'La décision est peut-être enregistrée. Vérifiez la liste',
        }),
      ),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['qualite', 'arbitrages'] }),
  });
};
