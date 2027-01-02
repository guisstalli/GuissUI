import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ChannelMessagesPage } from '../types';

/** Derniers messages reçus et envoyés, tous canaux, du plus récent au plus ancien. */
export const getMessagesQueryOptions = (limit: number) =>
  queryOptions<ChannelMessagesPage>({
    queryKey: ['agent-channel-messages', limit],
    queryFn: () =>
      api.get('/agent-channels/messages/', {
        params: { limit },
        silentErrors: true,
      }),
    placeholderData: (precedents) => precedents,
    refetchInterval: 15_000,
  });

export const useMessages = (limit: number) =>
  useQuery(getMessagesQueryOptions(limit));
