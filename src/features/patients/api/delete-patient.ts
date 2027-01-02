import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';
import { MutationConfig } from '@/lib/react-query';

import type { Patient } from '../types/types';

/** Toutes les listes, filtrées ou paginées, et la corbeille. */
const LISTES = { queryKey: ['patients'] };

/**
 * Soft-delete un patient (le marque comme supprimé)
 */
export const deletePatient = (id: number): Promise<void> => {
  return api.delete(`/depistage/patients/${id}/delete/`);
};

/**
 * Hard-delete un patient (suppression définitive)
 */
export const hardDeletePatient = (id: number): Promise<void> => {
  return api.delete(`/depistage/patients/${id}/hard-delete/`);
};

/**
 * Restaurer un patient soft-deleted
 */
export const restorePatient = (id: number): Promise<Patient> => {
  return api.post<Patient>(`/depistage/patients/${id}/restore/`);
};

type UseDeletePatientOptions = {
  mutationConfig?: MutationConfig<typeof deletePatient>;
};

/**
 * Hook React Query mutation pour soft-delete un patient
 */
export const useDeletePatient = ({
  mutationConfig = {},
}: UseDeletePatientOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: deletePatient,
    onSuccess: (data, id, ...args) => {
      queryClient.invalidateQueries(LISTES);
      addNotification({
        type: 'success',
        title: 'Fiche mise à la corbeille',
        message: 'Elle peut être restaurée depuis la corbeille.',
      });
      onSuccess?.(data, id, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "La fiche n'a pas pu être mise à la corbeille.",
      });
    },
    ...restConfig,
  });
};

type UseHardDeletePatientOptions = {
  mutationConfig?: MutationConfig<typeof hardDeletePatient>;
};

/**
 * Hook React Query mutation pour hard-delete un patient
 */
export const useHardDeletePatient = ({
  mutationConfig = {},
}: UseHardDeletePatientOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: hardDeletePatient,
    onSuccess: (data, id, ...args) => {
      queryClient.invalidateQueries(LISTES);
      addNotification({
        type: 'warning',
        title: 'Patient supprimé définitivement',
        message: 'Le patient a été supprimé de façon irréversible.',
      });
      onSuccess?.(data, id, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de supprimer définitivement le patient.',
      });
    },
    ...restConfig,
  });
};

type UseRestorePatientOptions = {
  mutationConfig?: MutationConfig<typeof restorePatient>;
};

/**
 * Hook React Query mutation pour restaurer un patient
 */
export const useRestorePatient = ({
  mutationConfig = {},
}: UseRestorePatientOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: restorePatient,
    onSuccess: (data, id, ...args) => {
      queryClient.invalidateQueries(LISTES);
      addNotification({
        type: 'success',
        title: 'Fiche restaurée',
        message: `La fiche de ${data.full_name} est de retour dans la liste.`,
      });
      onSuccess?.(data, id, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "La fiche n'a pas pu être restaurée.",
      });
    },
    ...restConfig,
  });
};
