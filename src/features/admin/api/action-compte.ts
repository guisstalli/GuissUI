import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

export type ActionCompte =
  | 'unique'
  | 'mot-de-passe'
  | 'second-facteur'
  | 'deconnexion';

export const actionCompte = ({
  id,
  action,
}: {
  id: number;
  action: ActionCompte;
}) => api.post(`/users/${id}/compte/${action}/`);

export const useActionCompte = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actionCompte,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
    },
  });
};
