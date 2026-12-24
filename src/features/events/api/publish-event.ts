import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EventStaff } from '../types/schemas';

export const publishEvent = (eventId: number): Promise<EventStaff> =>
  api.post<EventStaff>(`/events/${eventId}/publier/`);

export const unpublishEvent = (eventId: number): Promise<EventStaff> =>
  api.post<EventStaff>(`/events/${eventId}/depublier/`);

const useChangerPublication = (
  changer: (eventId: number) => Promise<EventStaff>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });
};

/** Rend l'événement visible sur le site public. */
export const usePublishEvent = () => useChangerPublication(publishEvent);

/** Repasse l'événement en brouillon : il disparaît du site public. */
export const useUnpublishEvent = () => useChangerPublication(unpublishEvent);
