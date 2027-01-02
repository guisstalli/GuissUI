import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import type {
  NettoyageRun,
  OperationNettoyage,
  PlanNettoyage,
} from '../types/types';
import { annonceEchec } from '../utils/echec-ecriture';

/** Journée + nature de l'opération : l'écran pilote désormais les deux. */
export type DemandeNettoyage = {
  jour: string;
  operation: OperationNettoyage;
};

/**
 * Refus métier du nettoyage (journée vide, archive introuvable, déjà restauré).
 * Chaque hook affiche son propre message : celui du client API ferait doublon.
 */
const REFUS_METIER = { silentStatusCodes: [400, 404, 409] };
/** Écritures : l'échec sans réponse a lui aussi son message. */
const ECRITURE = { silentErrors: true };

/**
 * Simulation : n'écrit rien, annonce ce qui serait supprimé.
 *
 * C'est ce que l'écran affiche avant de demander confirmation. Confirmer une
 * suppression sans en connaître la portée n'est pas une confirmation.
 */
export const simulerNettoyage = ({
  jour,
  operation,
}: DemandeNettoyage): Promise<PlanNettoyage> =>
  api.post<PlanNettoyage>(
    '/analytics/qualite/nettoyage/simulation/',
    { jour, operation },
    REFUS_METIER,
  );

export const useSimulerNettoyage = () => {
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: simulerNettoyage,
    onError: (erreur: unknown) => {
      const { data } = (erreur ?? {}) as { data?: { detail?: string } };
      addNotification({
        type: 'error',
        title: 'Simulation impossible',
        message: data?.detail ?? 'La journée n’a pas pu être analysée.',
      });
    },
  });
};

export const appliquerNettoyage = ({
  jour,
  operation,
}: DemandeNettoyage): Promise<NettoyageRun> =>
  api.post<NettoyageRun>(
    '/analytics/qualite/nettoyage/',
    { jour, operation },
    ECRITURE,
  );

export const useAppliquerNettoyage = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: appliquerNettoyage,
    onSuccess: (run) => {
      addNotification({
        type: 'success',
        title: 'Nettoyage effectué',
        message:
          `${run.fusions} champ(s) recopié(s), ${run.supprimes} examen(s) ` +
          `archivé(s), ${run.arbitrages_crees} valeur(s) à arbitrer. ` +
          'Le passage reste restaurable.',
      });
      onSuccess?.();
    },
    onError: (erreur: unknown) => {
      const { data } = (erreur ?? {}) as { data?: { detail?: string } };
      addNotification(
        annonceEchec(erreur, {
          titre: 'Nettoyage impossible',
          refus: data?.detail ?? 'Rien n’a été modifié.',
          peutEtre: 'Le nettoyage a peut-être été fait. Vérifiez l’historique',
        }),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['qualite'] }),
  });
};

export const getHistoriqueNettoyage = (): Promise<NettoyageRun[]> =>
  api.get<NettoyageRun[]>('/analytics/qualite/nettoyage/historique/', {
    silentErrors: true,
    silentForbidden: true,
  });

export const getHistoriqueNettoyageQueryOptions = () =>
  queryOptions({
    queryKey: ['qualite', 'nettoyage', 'historique'],
    queryFn: getHistoriqueNettoyage,
  });

export const useHistoriqueNettoyage = () =>
  useQuery(getHistoriqueNettoyageQueryOptions());

export const restaurerNettoyage = (runId: number): Promise<NettoyageRun> =>
  api.post<NettoyageRun>(
    `/analytics/qualite/nettoyage/${runId}/restaurer/`,
    {},
    ECRITURE,
  );

export const useRestaurerNettoyage = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: restaurerNettoyage,
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: 'Nettoyage restauré',
        message: 'Les examens archivés ont été réinsérés.',
      });
    },
    onError: (erreur: unknown) => {
      const { data } = (erreur ?? {}) as { data?: { detail?: string } };
      addNotification(
        annonceEchec(erreur, {
          titre: 'Restauration impossible',
          refus: data?.detail ?? 'Rien n’a été modifié.',
          peutEtre:
            'La restauration a peut-être été faite. Vérifiez l’historique',
        }),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['qualite'] }),
  });
};
