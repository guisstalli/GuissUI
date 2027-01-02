import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ChannelMessage, ChannelMessagesPage } from '../types';

const PAR_TRANCHE = 50;

const cle = ({ direction, id }: ChannelMessage) => `${direction}-${id}`;

/** Messages reçus et envoyés, tous canaux, du plus récent au plus ancien. */
export const getMessagesQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: ['agent-channel-messages', 'liste'],
    queryFn: ({ pageParam }) =>
      api.get<ChannelMessagesPage>('/agent-channels/messages/', {
        params: { limit: PAR_TRANCHE, offset: pageParam },
        silentErrors: true,
      }),
    initialPageParam: 0,
    getNextPageParam: ({ count, results }, _tranches, debut) => {
      const suite = debut + results.length;
      return results.length > 0 && suite < count ? suite : undefined;
    },
    // Un message arrivé entre deux tranches décale la suivante : même ligne
    // deux fois.
    select: ({ pages }) => [
      ...new Map(
        pages
          .flatMap(({ results }) => results)
          .map((message) => [cle(message), message]),
      ).values(),
    ],
    refetchInterval: 15_000,
  });

export const useMessages = () => useInfiniteQuery(getMessagesQueryOptions());
