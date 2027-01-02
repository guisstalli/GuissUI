import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

// =============================================================================
// TYPES
// =============================================================================

export interface PatientExamAdult {
  id: number;
  numero_examen: string;
  patient: number;
  patient_name: string;
  /** Identifiant du site : renvoye par l'API, il manquait a ce type. Sans
   *  lui, la correction du site ne peut pas pre-selectionner la valeur. */
  site: number | null;
  site_libelle: string | null;
  is_completed: boolean;
  created: string;
  modified: string;
}

export interface PatientExamChild {
  id: number;
  numero_examen: string;
  patient: number;
  patient_name: string;
  /** Identifiant du site : renvoye par l'API, il manquait a ce type. Sans
   *  lui, la correction du site ne peut pas pre-selectionner la valeur. */
  site: number | null;
  site_libelle: string | null;
  reflet_pupillaire: string | null;
  /** Absent quand l'état n'a pas pu être lu : ne vaut pas « en cours ». */
  is_completed?: boolean;
  fo: string | null;
  created: string;
  modified: string;
}

export interface PatientExamsResponse {
  adult: PatientExamAdult[];
  child: PatientExamChild[];
}

// =============================================================================
// API FUNCTION
// =============================================================================

/**
 * La liste ne dit pas si un examen d'enfant est terminé : on demande à part les
 * terminés. En cas d'échec l'état reste inconnu, et la liste s'affiche.
 */
const getExamensEnfantTermines = (
  patientId: number,
): Promise<Set<number> | null> =>
  api
    .get<{ results: { id: number }[] }>('/depistage/examens/enfants/', {
      params: { patient: patientId, is_completed: true, limit: 200 },
      silentErrors: true,
      silentForbidden: true,
    })
    .then(({ results }) => new Set(results.map(({ id }) => id)))
    .catch(() => null);

export const getPatientExams = async (
  patientId: number,
): Promise<PatientExamsResponse> => {
  const examens = await api.get<PatientExamsResponse>(
    `/depistage/patients/${patientId}/examens/`,
  );
  if (examens.child.length === 0) return examens;
  const termines = await getExamensEnfantTermines(patientId);
  return {
    ...examens,
    child: examens.child.map((examen) => ({
      ...examen,
      is_completed: termines ? termines.has(examen.id) : undefined,
    })),
  };
};

// =============================================================================
// QUERY HOOK
// =============================================================================

export const usePatientExams = ({
  patientId,
  enabled = true,
}: {
  patientId: number;
  enabled?: boolean;
}) => {
  return useQuery({
    queryKey: ['patient-exams', patientId],
    queryFn: () => getPatientExams(patientId),
    enabled: enabled && !!patientId,
    // Un examen vient peut-être d'être terminé sur sa page.
    staleTime: 0,
  });
};
