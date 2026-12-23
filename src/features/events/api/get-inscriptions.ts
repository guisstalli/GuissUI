import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

interface GetInscriptionsParams {
  statut?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export const getInscriptions = (
  eventId: number,
  params: GetInscriptionsParams = {},
) =>
  api.get(`/events/${eventId}/inscriptions/`, {
    params: params as Record<string, string | number | undefined>,
  });

export const useInscriptions = (
  eventId: number,
  params: GetInscriptionsParams = {},
) =>
  useQuery({
    queryKey: ['events', eventId, 'inscriptions', params],
    queryFn: () => getInscriptions(eventId, params),
    enabled: !!eventId,
    staleTime: 15_000,
  });

export type EventStats = {
  inscrits: number;
  presents: number;
  absents: number;
  annules: number;
  total: number;
  taux_presence: number;
};

export const getEventStats = (eventId: number): Promise<EventStats> =>
  api.get<EventStats>(`/events/${eventId}/statistiques/`);

export const useEventStats = (eventId: number, enabled = true) =>
  useQuery({
    queryKey: ['events', eventId, 'stats'],
    queryFn: () => getEventStats(eventId),
    enabled: enabled && !!eventId,
    staleTime: 15_000,
  });
