import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EventStaff } from '../types/schemas';

export const getEvent = (eventId: number): Promise<EventStaff> =>
  api.get<EventStaff>(`/events/${eventId}/`);

export const useEvent = (eventId: number) =>
  useQuery({
    queryKey: ['events', eventId],
    queryFn: () => getEvent(eventId),
    enabled: !!eventId,
    staleTime: 30_000,
  });
