import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useDicteeRelecturePayload } from '@/components/ui/dictation/use-dictee-relecture-payload';
import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';
import {
  avecRelecture,
  type DicteeRelecturePayload,
} from '@/lib/dictee/champs';
import { MutationConfig } from '@/lib/react-query';

import type { ExamenChildDetailApi } from '../../types/api-schemas';
import type { ExamenChildCreate } from '../../types/types';
import { extraireConclusionNonValidee } from '../../utils/conclusion-status';
import {
  estExamenModifie,
  messageEnregistrementImpossible,
  optionsVersion,
} from '../../utils/examen-modifie';
import { extraireMesuresManquantes } from '../../utils/mesures-non-faites';

import {
  getChildExamsQueryOptions,
  getChildExamQueryOptions,
  getIncompleteChildExamsQueryOptions,
} from './get-child-exams';

// =============================================================================
// CREATE CHILD EXAM (Complet - Stepper)
// =============================================================================

/**
 * Créer un examen enfant complet (pattern stepper)
 */
export const createChildExam = (
  data: ExamenChildCreate,
): Promise<ExamenChildDetailApi> => {
  return api.post<ExamenChildDetailApi>(
    '/depistage/examens/enfants/create/',
    data,
    // Le 409 « examen déjà ouvert aujourd'hui » est un résultat métier : la
    // fenêtre le traduit en bandeau de reprise. Le toast automatique du client
    // API s'y ajoutait et faisait croire à une panne.
    { silentStatusCodes: [409] },
  );
};

type UseCreateChildExamOptions = {
  mutationConfig?: MutationConfig<typeof createChildExam>;
};

export const useCreateChildExam = ({
  mutationConfig = {},
}: UseCreateChildExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: createChildExam,
    onSuccess: (data, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen créé',
        message: `L'examen ${data.numero_examen} a été créé.`,
      });
      onSuccess?.(data, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible de créer l'examen.",
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// CREATE CHILD EXAM (Minimal)
// =============================================================================

/**
 * Créer un examen enfant minimal (sans données techniques/cliniques)
 */
export const createMinimalChildExam = (
  data: ExamenChildCreate,
): Promise<ExamenChildDetailApi> => {
  return api.post<ExamenChildDetailApi>(
    '/depistage/examens/enfants/create/minimal/',
    data,
  );
};

type UseCreateMinimalChildExamOptions = {
  mutationConfig?: MutationConfig<typeof createMinimalChildExam>;
};

export const useCreateMinimalChildExam = ({
  mutationConfig = {},
}: UseCreateMinimalChildExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: createMinimalChildExam,
    onSuccess: (data, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen créé',
        message: `L'examen ${data.numero_examen} a été créé (minimal).`,
      });
      onSuccess?.(data, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible de créer l'examen.",
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// UPDATE TECHNICAL DATA
// =============================================================================

type UpdateTechnicalParams = {
  id: number;
  data: Record<string, unknown>;
  /** Version lue de l'examen : l'API refuse l'écriture (409) si elle a changé. */
  version?: string;
};

/**
 * Mettre à jour les données techniques (PUT)
 */
export const updateTechnicalData = ({
  id,
  data,
  version,
}: UpdateTechnicalParams): Promise<ExamenChildDetailApi> => {
  return api.put<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/technical/`,
    data,
    // Un 400 porte la règle de saisie à corriger : le hook l'affiche lui-même.
    {
      ...optionsVersion(version),
      silentStatusCodes: version === undefined ? [400] : [400, 409],
    },
  );
};

/**
 * Mettre à jour partiellement les données techniques (PATCH)
 */
export const patchTechnicalData = ({
  id,
  data,
}: UpdateTechnicalParams): Promise<ExamenChildDetailApi> => {
  return api.patch<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/technical/`,
    data,
  );
};

type UseUpdateTechnicalDataOptions = {
  mutationConfig?: MutationConfig<typeof updateTechnicalData>;
};

export const useUpdateTechnicalData = ({
  mutationConfig = {},
}: UseUpdateTechnicalDataOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: updateTechnicalData,
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Données techniques mises à jour',
        message: 'Les données techniques ont été enregistrées.',
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: (error) => {
      // L'écran d'examen explique le conflit et propose un choix.
      if (estExamenModifie(error)) return;
      // Un refus de saisie (400) dit quel champ corriger : on l'affiche tel
      // quel plutôt qu'un « impossible » qui laissait le praticien bloqué
      // (prod, 17/09/2026, reflet pupillaire).
      const refusDeSaisie = (error as { status?: number }).status === 400;
      addNotification({
        type: 'error',
        title: refusDeSaisie ? 'Saisie à corriger' : 'Erreur',
        message:
          refusDeSaisie && error.message
            ? error.message
            : messageEnregistrementImpossible(
                error,
                'Impossible de mettre à jour les données techniques.',
              ),
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// UPDATE CLINICAL DATA
// =============================================================================

type UpdateClinicalParams = {
  id: number;
  data: Record<string, unknown>;
  /** Version lue de l'examen : l'API refuse l'écriture (409) si elle a changé. */
  version?: string;
};

/**
 * Mettre à jour les données cliniques (PUT)
 */
export const updateClinicalData = ({
  id,
  data,
  version,
}: UpdateClinicalParams): Promise<ExamenChildDetailApi> => {
  return api.put<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/clinical/`,
    data,
    optionsVersion(version),
  );
};

/**
 * Mettre à jour partiellement les données cliniques (PATCH)
 */
export const patchClinicalData = ({
  id,
  data,
}: UpdateClinicalParams): Promise<ExamenChildDetailApi> => {
  return api.patch<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/clinical/`,
    data,
  );
};

type UseUpdateClinicalDataOptions = {
  mutationConfig?: MutationConfig<typeof updateClinicalData>;
};

export const useUpdateClinicalData = ({
  mutationConfig = {},
}: UseUpdateClinicalDataOptions = {}) => {
  const relecture = useDicteeRelecturePayload();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: ({ id, data, version }) =>
      updateClinicalData({ id, data: avecRelecture(data, relecture), version }),
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Données cliniques mises à jour',
        message: 'Les données cliniques ont été enregistrées.',
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: (error) => {
      if (estExamenModifie(error)) return;
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEnregistrementImpossible(
          error,
          'Impossible de mettre à jour les données cliniques.',
        ),
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// DELETE EXAM
// =============================================================================

/**
 * Supprimer un examen enfant
 */
// =============================================================================
// COMPLETE (FINALIZE) EXAM
// =============================================================================

export const completeChildExam = ({
  id,
  relecture = {},
  mesuresNonFaites,
}: {
  id: number;
  relecture?: DicteeRelecturePayload;
  /** Motif par mesure exigée non réalisée (protocole de finalisation). */
  mesuresNonFaites?: Record<string, string>;
}): Promise<ExamenChildDetailApi> => {
  return api.post<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/complete/`,
    avecRelecture(
      {
        mark_completed: true,
        ...(mesuresNonFaites && { mesures_non_faites: mesuresNonFaites }),
      },
      relecture,
    ),
  );
};

type UseCompleteChildExamOptions = {
  mutationConfig?: MutationConfig<typeof completeChildExam>;
};

export const useCompleteChildExam = ({
  mutationConfig = {},
}: UseCompleteChildExamOptions = {}) => {
  const relecture = useDicteeRelecturePayload();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: ({ id, mesuresNonFaites }) =>
      completeChildExam({ id, relecture, mesuresNonFaites }),
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getChildExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen finalisé',
        message: `L'examen ${data.numero_examen} a été marqué comme complet.`,
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: (error) => {
      // Mesures exigées sans motif : le dialogue de motifs prend le relais.
      if (extraireMesuresManquantes(error)) return;
      // D39 : conclusion non validée par un médecin (400 `conclusion_non_validee`).
      const conclusionNonValidee = extraireConclusionNonValidee(error);
      if (conclusionNonValidee) {
        addNotification({
          type: 'error',
          title: 'Conclusion à valider',
          message: conclusionNonValidee,
        });
        return;
      }
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible de finaliser l'examen.",
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// UNCOMPLETE EXAM
// =============================================================================

export const uncompleteChildExam = ({
  id,
}: {
  id: number;
}): Promise<ExamenChildDetailApi> => {
  return api.post<ExamenChildDetailApi>(
    `/depistage/examens/enfants/${id}/uncomplete/`,
    {},
  );
};

type UseUncompleteChildExamOptions = {
  mutationConfig?: MutationConfig<typeof uncompleteChildExam>;
};

export const useUncompleteChildExam = ({
  mutationConfig = {},
}: UseUncompleteChildExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: uncompleteChildExam,
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getChildExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen rouvert',
        message: `L'examen ${data.numero_examen} a été marqué comme en cours.`,
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible de rouvrir l'examen.",
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// DELETE EXAM
// =============================================================================

export const deleteChildExam = (id: number): Promise<void> => {
  return api.delete(`/depistage/examens/enfants/${id}/delete/`);
};

type UseDeleteChildExamOptions = {
  mutationConfig?: MutationConfig<typeof deleteChildExam>;
};

export const useDeleteChildExam = ({
  mutationConfig = {},
}: UseDeleteChildExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: deleteChildExam,
    onSuccess: (data, id, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getChildExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteChildExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen supprimé',
        message: "L'examen a été supprimé.",
      });
      onSuccess?.(data, id, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: "Impossible de supprimer l'examen.",
      });
    },
    ...restConfig,
  });
};
