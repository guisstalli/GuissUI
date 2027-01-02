import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

export interface SiteSuggestion {
  site: { id: number; libelle: string; code: string } | null;
  raison:
    | 'evenement_du_jour'
    | 'site_unique_compte'
    | 'recence_personnelle'
    | null;
  libelle_raison: string;
}

/** GET /depistage/sites/suggestion-du-jour/ : suggestion déterministe (champ laissé vide). */
export const getSiteSuggestionDuJour = (): Promise<SiteSuggestion> =>
  api.get<SiteSuggestion>('/depistage/sites/suggestion-du-jour/', {
    silentErrors: true,
  });

export const getSiteSuggestionQueryOptions = () =>
  queryOptions({
    queryKey: ['sites', 'suggestion-du-jour'],
    queryFn: getSiteSuggestionDuJour,
    staleTime: 5 * 60 * 1000,
  });

export const useSiteSuggestionDuJour = (enabled = true) =>
  useQuery({ ...getSiteSuggestionQueryOptions(), enabled });
