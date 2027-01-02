import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type { GroupeSitesDoublons } from '../types/types';
import { annonceEchec } from '../utils/echec-ecriture';

export const getSitesDoublons = (): Promise<GroupeSitesDoublons[]> =>
  api.get<GroupeSitesDoublons[]>('/analytics/qualite/sites/doublons/', {
    silentErrors: true,
    silentForbidden: true,
  });

export const getSitesDoublonsQueryOptions = () =>
  queryOptions({
    queryKey: ['qualite', 'sites', 'doublons'],
    queryFn: getSitesDoublons,
  });

export const useSitesDoublons = () => useQuery(getSitesDoublonsQueryOptions());

export const fusionnerSites = (entree: {
  garde: number;
  doublons: number[];
}): Promise<Record<string, number | number[]>> =>
  // Le hook porte son propre message, sans réponse comprise.
  api.post('/analytics/qualite/sites/fusion/', entree, { silentErrors: true });

export const useFusionnerSites = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: fusionnerSites,
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: 'Sites réunis',
        message:
          'Examens et patients repointés sur le site conservé. Le double est ' +
          'désactivé, pas supprimé : son code figure dans des exports déjà ' +
          'transmis.',
      });
    },
    onError: (erreur: unknown) => {
      const { data } = (erreur ?? {}) as { data?: { detail?: string } };
      addNotification(
        annonceEchec(erreur, {
          titre: 'Fusion impossible',
          refus: data?.detail ?? 'Rien n’a été modifié.',
          peutEtre: 'Les sites sont peut-être réunis. Vérifiez la liste',
        }),
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['qualite'] });
      queryClient.invalidateQueries({ queryKey: ['sites'] });
    },
  });
};
