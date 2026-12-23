import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EventCreateInput, EventStaff } from '../types/schemas';

export const createEvent = (data: EventCreateInput): Promise<EventStaff> =>
  api.post<EventStaff>('/events/creer/', data);

export const useCreateEvent = ({
  onSuccess,
  onError,
}: { onSuccess?: () => void; onError?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      onSuccess?.();
    },
    onError,
  });
};
