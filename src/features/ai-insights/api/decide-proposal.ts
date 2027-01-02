import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Proposal } from '../types';

export type Decision = 'apply' | 'reject' | 'quarantine' | 'retract';

/** Applique, rejette, met de côté, ou retire une leçon déjà appliquée. */
export const deciderProposition = ({
  id,
  decision,
  motif,
}: {
  id: number;
  decision: Decision;
  /** Exigé par le serveur pour rejeter et pour mettre de côté. */
  motif?: string;
}): Promise<Proposal> =>
  api.post(
    `/ai-reports/insights/proposals/${id}/${decision}/`,
    motif ? { reason: motif } : {},
    { silentErrors: true },
  );

export const useDeciderProposition = ({
  onSuccess,
}: {
  onSuccess: (decision: Decision) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deciderProposition,
    onSuccess: (_, { decision }) => onSuccess(decision),
    // Un refus (409) change aussi l'état : la règle visée a pu bouger.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] }),
  });
};
