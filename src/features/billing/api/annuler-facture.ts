import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Facture } from '../types/schemas';

import { rafraichirFactures } from './rafraichir-factures';

const annulerFacture = (id: number): Promise<Facture> =>
  api.post(`/billing/factures/${id}/annuler/`);

export const useAnnulerFacture = ({
  mutationConfig,
}: {
  mutationConfig?: { onSuccess?: (facture: Facture) => void };
} = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: annulerFacture,
    onSuccess: (facture) => mutationConfig?.onSuccess?.(facture),
    onSettled: () => void rafraichirFactures(queryClient),
  });
};
