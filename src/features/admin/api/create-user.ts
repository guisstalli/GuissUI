import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { normaliserTelephone } from '@/utils/phone';

import type { CreateUserInput } from '../types/schemas';

export const createUser = (data: CreateUserInput) =>
  api.post('/users/admin/create/', {
    ...data,
    phone_number: normaliserTelephone(data.phone_number),
  });

export const useCreateUser = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
    },
  });
};
