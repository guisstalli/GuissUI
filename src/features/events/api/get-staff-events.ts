import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { EventStaff } from '../types/schemas';

interface GetStaffEventsParams {
  statut?: string;
  pour_conducteurs?: boolean;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
}

type PageEvenements = { count: number; results: EventStaff[] };

export const getStaffEvents = (
  params: GetStaffEventsParams = {},
): Promise<PageEvenements> =>
  api.get('/events/', {
    params: params as Record<
      string,
      string | number | boolean | undefined | null
    >,
  });

export const useStaffEvents = (
  params: GetStaffEventsParams = {},
  { enabled = true }: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: ['events', 'staff', params],
    queryFn: () => getStaffEvents(params),
    staleTime: 30_000,
    enabled,
  });
