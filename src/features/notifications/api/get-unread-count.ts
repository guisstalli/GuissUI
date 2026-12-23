import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import { useSocketStatusStore } from '../stores/socket-status-store';
import type { UnreadCount } from '../types/schemas';

/** La socket invalide le compteur : le sondage n'est alors qu'un filet. */
export const POLL_CONNECTED_MS = 5 * 60_000;
export const POLL_DISCONNECTED_MS = 30_000;

const getUnreadCount = (): Promise<UnreadCount> =>
  api.get<UnreadCount>('/notifications/unread-count/');

export const getUnreadCountQueryOptions = (isSocketConnected = false) =>
  queryOptions({
    queryKey: ['notifications', 'unread-count'],
    queryFn: getUnreadCount,
    refetchInterval: isSocketConnected
      ? POLL_CONNECTED_MS
      : POLL_DISCONNECTED_MS,
  });

export const useUnreadCount = () => {
  const isSocketConnected = useSocketStatusStore((state) => state.isConnected);
  return useQuery(getUnreadCountQueryOptions(isSocketConnected));
};
