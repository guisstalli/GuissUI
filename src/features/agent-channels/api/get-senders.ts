import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { allowedSenderSchema, type AllowedSender } from '../types';

export const getSendersQueryOptions = () =>
  queryOptions<AllowedSender[]>({
    queryKey: ['agent-channel-senders'],
    queryFn: async () => {
      const data = await api.get<AllowedSender[]>('/agent-channels/senders/');
      const parsed = z.array(allowedSenderSchema).safeParse(data);
      if (!parsed.success) {
        console.warn(
          '[agent-channels] Dérive de contrat senders:',
          parsed.error.issues,
        );
        return data;
      }
      return parsed.data;
    },
  });

export const useSenders = () => useQuery(getSendersQueryOptions());
