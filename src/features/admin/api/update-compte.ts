import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ModifierCompteInput } from '../types/compte';

type UpdateCompteInput = {
  id: number;
  data: Partial<ModifierCompteInput & { role: string }>;
};

export const updateCompte = ({ id, data }: UpdateCompteInput) =>
  api.patch(`/users/${id}/compte/`, {
    ...data,
    // Un champ vidé doit partir : `undefined` serait retiré du JSON.
    ...('phone_number' in data && { phone_number: data.phone_number ?? null }),
  });

export const useUpdateCompte = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCompte,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
    },
  });
};
