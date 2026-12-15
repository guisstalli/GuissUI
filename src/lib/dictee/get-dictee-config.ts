import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

export const dicteeConfigSchema = z.object({
  disponible: z.boolean(),
  champs: z.array(z.string()),
  duree_max_s: z.number(),
  langue: z.string(),
});

export type DicteeConfig = z.infer<typeof dicteeConfigSchema>;

export const getDicteeConfig = async (): Promise<DicteeConfig> =>
  dicteeConfigSchema.parse(
    await api.get('/dictee/config/', { silentErrors: true }),
  );

export const getDicteeConfigQueryOptions = () =>
  queryOptions({
    queryKey: ['dictee', 'config'],
    queryFn: getDicteeConfig,
    // Réglage d'administration : stable à l'échelle d'une consultation.
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

export const useDicteeConfig = () => useQuery(getDicteeConfigQueryOptions());
