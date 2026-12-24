import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

type AccesApplicationInput = {
  id: number;
  application: string;
  acces: string | null;
};

export const setAccesApplication = ({
  id,
  application,
  acces,
}: AccesApplicationInput) =>
  api.put(`/users/${id}/compte/applications/${application}/`, { acces });

export const useSetAccesApplication = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setAccesApplication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
    },
  });
};
