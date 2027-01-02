import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Site } from '../types';

/** Fiche complète d'un site : la liste n'a pas l'adresse. */
export const useSite = (siteId: number | undefined) =>
  useQuery({
    queryKey: ['sites', 'fiche', siteId],
    queryFn: () => api.get<Site>(`/depistage/sites/${siteId}/`),
    enabled: siteId !== undefined,
  });
