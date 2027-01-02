import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

import type { DroitsSaisie } from '../utils/etapes-examen';

/** Ce que la personne connectée peut saisir dans un examen, selon le serveur. */
export function useDroitsSaisie() {
  const { data, isError, refetch } = useMyCapabilities();
  const droits: DroitsSaisie = {
    patient: hasCapability(data, CAPABILITY.PATIENTS_WRITE),
    technique: hasCapability(data, CAPABILITY.EXAMS_TECHNICAL_WRITE),
    clinique: hasCapability(data, CAPABILITY.EXAMS_CLINICAL_WRITE),
    conclusion: hasCapability(data, CAPABILITY.EXAMS_CONCLUSION_WRITE),
  };
  return { droits, connus: !!data, enErreur: isError && !data, refetch };
}
