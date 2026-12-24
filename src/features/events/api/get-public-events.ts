import { useInfiniteQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { PaginatedEvents } from '../types/schemas';

/** Journées demandées à la fois ; « Afficher plus » charge les suivantes. */
const TAILLE_PAGE = 24;

interface GetPublicEventsParams {
  /** Journées passées, de la plus récente à la plus ancienne. */
  passes?: boolean;
  limit?: number;
  offset?: number;
}

export const getPublicEvents = ({
  passes = false,
  limit = TAILLE_PAGE,
  offset = 0,
}: GetPublicEventsParams = {}): Promise<PaginatedEvents> =>
  api.get('/events/public/', {
    params: { passes: passes ? 1 : undefined, limit, offset },
    silentErrors: true,
  });

export const usePublicEvents = ({ passes = false } = {}) =>
  useInfiniteQuery({
    queryKey: ['events', 'public', { passes }],
    queryFn: ({ pageParam }) => getPublicEvents({ passes, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (page, _pages, offset) =>
      page.next ? offset + page.results.length : undefined,
    staleTime: 60_000,
  });
