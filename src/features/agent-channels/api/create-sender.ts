import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { AllowedSender, NouvelleLiaison } from '../types';

/**
 * Demande une liaison : le serveur envoie un code au numéro ou à l'adresse.
 * Refaite sur une liaison jamais confirmée, elle la remplace et envoie un
 * nouveau code.
 */
export const createSender = (data: NouvelleLiaison): Promise<AllowedSender> =>
  api.post('/agent-channels/senders/', data);

export const useCreateSender = ({
  onSuccess,
}: { onSuccess?: (liaison: AllowedSender) => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSender,
    onSuccess: (liaison) => {
      queryClient.invalidateQueries({ queryKey: ['agent-channel-senders'] });
      onSuccess?.(liaison);
    },
  });
};
