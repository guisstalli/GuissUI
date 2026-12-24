import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EnvoiRegles, ReglesNotifications } from '../types/regles';

import { getReglesQueryOptions } from './get-regles';

const updateRegles = (data: EnvoiRegles): Promise<ReglesNotifications> =>
  api.patch<ReglesNotifications>('/notifications/regles/', data, {
    silentErrors: true,
  });

export const useUpdateRegles = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateRegles,
    onSuccess: (regles) => {
      queryClient.setQueryData(getReglesQueryOptions().queryKey, regles);
      onSuccess?.();
    },
  });
};
