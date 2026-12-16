import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { comptesARelireSchema, type ComptesARelire } from '../types/schemas';

/**
 * Le compteur vit dans la vue d'ensemble (`a_relire`). On n'en lit que cette
 * clé : le reste de la réponse appartient à la feature analytics.
 */
const enveloppeSchema = z.object({ a_relire: comptesARelireSchema });

export const getARelireComptes = async (): Promise<ComptesARelire> => {
  const reponse = await api.get('/analytics/overview/');
  return enveloppeSchema.parse(reponse).a_relire;
};

export const getARelireComptesQueryOptions = () =>
  queryOptions({
    queryKey: ['a-relire', 'comptes'],
    queryFn: getARelireComptes,
    staleTime: 60_000,
  });

export const useARelireComptes = ({
  enabled = true,
}: { enabled?: boolean } = {}) =>
  useQuery({ ...getARelireComptesQueryOptions(), enabled });
