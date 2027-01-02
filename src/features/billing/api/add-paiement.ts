import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Paiement, PaiementCreate } from '../types/schemas';

import { rafraichirFactures } from './rafraichir-factures';

export const addPaiement = ({
  factureId,
  data,
}: {
  factureId: number;
  data: PaiementCreate;
}): Promise<Paiement> =>
  api.post(`/billing/factures/${factureId}/paiements/`, data, {
    silentErrors: true,
  });

export const useAddPaiement = ({
  mutationConfig,
}: {
  mutationConfig?: { onSuccess?: (paiement: Paiement) => void };
} = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addPaiement,
    onSuccess: (paiement) => mutationConfig?.onSuccess?.(paiement),
    // Après un échec aussi : si la réponse s'est perdue, le paiement peut être
    // enregistré, et le reste dû doit le montrer avant une seconde tentative.
    onSettled: () => void rafraichirFactures(queryClient),
  });
};
