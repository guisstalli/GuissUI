import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useDicteeRelecturePayload } from '@/components/ui/dictation/use-dictee-relecture-payload';
import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';
import { avecRelecture } from '@/lib/dictee/champs';
import { MutationConfig } from '@/lib/react-query';

import type { ExamenAdultDetailApi } from '../../types/api-schemas';
import type {
  ExamenAdultCreate,
  ExamenAdultProgressive,
  ExamenAdultComplete,
} from '../../types/types';
import { extraireConclusionNonValidee } from '../../utils/conclusion-status';
import {
  estExamenModifie,
  messageEnregistrementImpossible,
  optionsVersion,
} from '../../utils/examen-modifie';
import type {
  mapTechnicalFormToApi,
  mapClinicalFormToApi,
} from '../../utils/form-to-api-mappers';
import { extraireMesuresManquantes } from '../../utils/mesures-non-faites';

import {
  getAdultExamsQueryOptions,
  getAdultExamQueryOptions,
  getIncompleteAdultExamsQueryOptions,
} from './get-adult-exams';

// =============================================================================
// CREATE ADULT EXAM
// =============================================================================

/**
 * Créer un nouvel examen adulte
 */
export const createAdultExam = (
  data: ExamenAdultCreate,
): Promise<ExamenAdultDetailApi> => {
  return api.post<ExamenAdultDetailApi>(
    '/depistage/examens/adultes/create/',
    data,
    // Le 409 « examen déjà ouvert aujourd'hui » est un résultat métier : la
    // fenêtre de création le traduit en bandeau de reprise. Le toast
    // automatique du client API s'y ajoutait et faisait croire à une panne.
    { silentStatusCodes: [409] },
  );
};

type UseCreateAdultExamOptions = {
  mutationConfig?: MutationConfig<typeof createAdultExam>;
};

export const useCreateAdultExam = ({
  mutationConfig = {},
}: UseCreateAdultExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: createAdultExam,
    onSuccess: (data, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Examen créé',
        message: `L'examen ${data.numero_examen} a été créé.`,
      });
      onSuccess?.(data, ...args);
    },
    onError: (error) => {
      // Un écran sans bandeau de reprise garde le message du serveur, qui dit
      // quoi faire, plutôt qu'un « impossible » générique.
      const conflit = (error as { status?: number }).status === 409;
      addNotification({
        type: 'error',
        title: 'Erreur',
        message:
          conflit && error.message
            ? error.message
            : "Impossible de créer l'examen.",
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// ADD TECHNICAL DATA
// =============================================================================

/** Les écritures par volet rendent l'examen dans une enveloppe, avec son état de complétion. */
type ReponseVolet =
  | ExamenAdultDetailApi
  | { examen: ExamenAdultDetailApi; completion_status?: unknown };

const extraireExamen = (reponse: ReponseVolet): ExamenAdultDetailApi =>
  'examen' in reponse ? reponse.examen : reponse;

type AddTechnicalParams = {
  id: number;
  /** Blocs à écrire : l'API laisse inchangé tout bloc absent. */
  data: Partial<ReturnType<typeof mapTechnicalFormToApi>>;
  /** Version lue de l'examen : l'API refuse l'écriture (409) si elle a changé. */
  version?: string;
};

/**
 * Ajouter les données techniques à un examen adulte
 */
export const addTechnicalData = async ({
  id,
  data,
  version,
}: AddTechnicalParams): Promise<ExamenAdultDetailApi> => {
  const reponse = await api.post<ReponseVolet>(
    `/depistage/examens/adultes/${id}/add-technical/`,
    data,
    optionsVersion(version),
  );
  return extraireExamen(reponse);
};

type UseAddTechnicalDataOptions = {
  mutationConfig?: MutationConfig<typeof addTechnicalData>;
};

export const useAddTechnicalData = ({
  mutationConfig = {},
}: UseAddTechnicalDataOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: addTechnicalData,
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Données techniques enregistrées',
        message: "Les données techniques ont été ajoutées à l'examen.",
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: (erreur) => {
      // L'écran d'examen explique le conflit et propose un choix.
      if (estExamenModifie(erreur)) return;
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEnregistrementImpossible(
          erreur,
          "Impossible d'enregistrer les données techniques.",
        ),
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// ADD CLINICAL DATA
// =============================================================================

type VoletClinique = ReturnType<typeof mapClinicalFormToApi>;
type DonneesCliniques = Partial<Omit<VoletClinique, 'od' | 'og'>> & {
  od?: Partial<VoletClinique['od']>;
  og?: Partial<VoletClinique['og']>;
};

type AddClinicalParams = {
  id: number;
  /** Blocs à écrire : l'API laisse inchangé tout bloc absent. */
  data: DonneesCliniques;
  /** Version lue de l'examen : l'API refuse l'écriture (409) si elle a changé. */
  version?: string;
};

/**
 * Ajouter les données cliniques à un examen adulte
 */
export const addClinicalData = async ({
  id,
  data,
  version,
}: AddClinicalParams): Promise<ExamenAdultDetailApi> => {
  const reponse = await api.post<ReponseVolet>(
    `/depistage/examens/adultes/${id}/add-clinical/`,
    data,
    optionsVersion(version),
  );
  return extraireExamen(reponse);
};

type UseAddClinicalDataOptions = {
  mutationConfig?: MutationConfig<typeof addClinicalData>;
};

export const useAddClinicalData = ({
  mutationConfig = {},
}: UseAddClinicalDataOptions = {}) => {
  const relecture = useDicteeRelecturePayload();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: ({ id, data, version }) =>
      addClinicalData({ id, data: avecRelecture(data, relecture), version }),
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Données cliniques enregistrées',
        message: "Les données cliniques ont été ajoutées à l'examen.",
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: (erreur) => {
      // L'écran d'examen explique le conflit et propose un choix.
      if (estExamenModifie(erreur)) return;
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEnregistrementImpossible(
          erreur,
          "Impossible d'enregistrer les données cliniques.",
        ),
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// UPDATE SECTION (Progressive)
// =============================================================================

type UpdateSectionParams = {
  id: number;
  data: ExamenAdultProgressive;
};

/**
 * Mettre à jour une section spécifique d'un examen adulte
 */
export const updateSection = ({
  id,
  data,
}: UpdateSectionParams): Promise<ExamenAdultDetailApi> => {
  return api.patch<ExamenAdultDetailApi>(
    `/depistage/examens/adultes/${id}/section/`,
    data,
  );
};

type UseUpdateSectionOptions = {
  mutationConfig?: MutationConfig<typeof updateSection>;
};

export const useUpdateSection = ({
  mutationConfig = {},
}: UseUpdateSectionOptions = {}) => {
  const relecture = useDicteeRelecturePayload();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: ({ id, data }) =>
      updateSection({ id, data: avecRelecture(data, relecture) }),
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamQueryOptions(variables.id).queryKey,
      });
      addNotification({
        type: 'success',
        title: 'Section mise à jour',
        message: `La section ${variables.data.section} a été mise à jour.`,
      });
      onSuccess?.(data, variables, ...args);
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de mettre à jour la section.',
      });
    },
    ...restConfig,
  });
};

// =============================================================================
// COMPLETE EXAM
// =============================================================================

type CompleteExamParams = {
  id: number;
  data?: ExamenAdultComplete;
};

/**
 * Finaliser un examen adulte
 */
export const completeAdultExam = ({
  id,
  data,
}: CompleteExamParams): Promise<ExamenAdultDetailApi> => {
  return api.post<ExamenAdultDetailApi>(
    `/depistage/examens/adultes/${id}/complete/`,
    data || { mark_completed: true },
  );
};

type UseCompleteAdultExamOptions = {
  mutationConfig?: MutationConfig<typeof completeAdultExam>;
};

export const useCompleteAdultExam = ({
  mutationConfig = {},
}: UseCompleteAdultExamOptions = {}) => {
  const relecture = useDicteeRelecturePayload();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: ({ id, data }) =>
      completeAdultExam({
        id,
        data: avecRelecture(data ?? { mark_completed: true }, relecture),
      }),
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getAdultExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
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

type UncompleteExamParams = { id: number };

export const uncompleteAdultExam = ({
  id,
}: UncompleteExamParams): Promise<ExamenAdultDetailApi> => {
  return api.post<ExamenAdultDetailApi>(
    `/depistage/examens/adultes/${id}/uncomplete/`,
    {},
  );
};

type UseUncompleteAdultExamOptions = {
  mutationConfig?: MutationConfig<typeof uncompleteAdultExam>;
};

export const useUncompleteAdultExam = ({
  mutationConfig = {},
}: UseUncompleteAdultExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: uncompleteAdultExam,
    onSuccess: (data, variables, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamQueryOptions(variables.id).queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getAdultExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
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

/**
 * Supprimer un examen adulte
 */
export const deleteAdultExam = (id: number): Promise<void> => {
  return api.delete(`/depistage/examens/adultes/${id}/delete/`);
};

type UseDeleteAdultExamOptions = {
  mutationConfig?: MutationConfig<typeof deleteAdultExam>;
};

export const useDeleteAdultExam = ({
  mutationConfig = {},
}: UseDeleteAdultExamOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: deleteAdultExam,
    onSuccess: (data, id, ...args) => {
      queryClient.invalidateQueries({
        queryKey: getAdultExamsQueryOptions().queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: getIncompleteAdultExamsQueryOptions().queryKey,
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
