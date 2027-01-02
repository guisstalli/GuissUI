import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/**
 * Les propositions de l'assistant sont-elles servies ici ? Le serveur les ferme
 * en production (403) sans le dire ailleurs : le menu lui pose la question une
 * fois. Une panne n'est pas une fermeture, l'entrée reste alors visible.
 */
export function usePropositionsOuvertes({ enabled }: { enabled: boolean }) {
  const { data, isError } = useQuery({
    queryKey: ['ecrans-de-chantier', 'propositions'],
    queryFn: async () => {
      try {
        await api.get('/ai-reports/insights/proposals/', {
          params: { limit: 1 },
          silentErrors: true,
          silentForbidden: true,
        });
        return true;
      } catch (erreur) {
        if ((erreur as { status?: number }).status === 403) return false;
        throw erreur;
      }
    },
    staleTime: Infinity,
    enabled,
  });
  return data === true || isError;
}
