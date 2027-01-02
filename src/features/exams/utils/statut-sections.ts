import type { SectionStatus } from '../components/adult-exam-types';
import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../types/api-schemas';

import {
  BLOCS_BIOMICROSCOPIE,
  BLOCS_CLINIQUES_ENFANT,
  BLOCS_TECHNIQUES,
  BLOCS_VOLET_CLINIQUE,
  type BlocsServeur,
  blocsExamenAdulte,
  blocsExamenEnfant,
} from './blocs-examen';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from './conclusion-status';

/** Une ligne enregistrée vide (tout à `null`, `false` ou liste vide) n'est pas une mesure. */
function estRenseigne(blocs: BlocsServeur, bloc: string): boolean {
  return Object.values(blocs[bloc] ?? {}).some((valeur) =>
    Array.isArray(valeur)
      ? valeur.length > 0
      : valeur !== null &&
        valeur !== undefined &&
        valeur !== '' &&
        valeur !== false,
  );
}

const conclusionFaite = (
  examen: ExamenAdultDetailApi | ExamenChildDetailApi,
): boolean =>
  hasFilledConclusion(examen.clinical_examen?.conclusion) &&
  !conclusionEstAValider(examen.clinical_examen?.conclusion);

/** Sections cochées de l'examen adulte : seulement ce que le serveur a VRAIMENT. */
export function statutExamenAdulte(
  examen: ExamenAdultDetailApi,
  nombreFichiers: number,
): SectionStatus {
  const blocs = blocsExamenAdulte(examen);
  const fait = (bloc: string) => estRenseigne(blocs, bloc);
  return {
    technical: {
      acuity: fait('visualAcuity'),
      refraction: fait('refraction'),
      tension: fait('ocularTension'),
      pachymetry: fait('pachymetry'),
    },
    clinical: {
      plaintes: fait('plaintes'),
      // Les deux segments des deux yeux, comme à la finalisation (PRE-1).
      biomicroscopy: BLOCS_BIOMICROSCOPIE.every(fait),
      perimetry: fait('perimetry'),
      attachments: nombreFichiers > 0,
    },
    conclusion: conclusionFaite(examen),
  };
}

export function statutExamenEnfant(examen: ExamenChildDetailApi) {
  const blocs = blocsExamenEnfant(examen);
  const fait = (bloc: string) => estRenseigne(blocs, bloc);
  return {
    technical: BLOCS_TECHNIQUES.some(fait),
    clinical: BLOCS_CLINIQUES_ENFANT.some(fait),
    complementary: BLOCS_VOLET_CLINIQUE.some(fait),
    conclusion: conclusionFaite(examen),
  };
}

/** Onglets de l'étape Technique de l'enfant : « fait » si le serveur a une valeur. */
export function ongletsTechniquesEnfant(examen: ExamenChildDetailApi) {
  const blocs = blocsExamenEnfant(examen);
  const fait = (bloc: string) => estRenseigne(blocs, bloc);
  return {
    acuity: fait('visualAcuity'),
    refraction: fait('refraction'),
    tension: fait('ocularTension') || fait('pachymetry'),
  };
}

export function ongletsComplementairesEnfant(examen: ExamenChildDetailApi) {
  const blocs = blocsExamenEnfant(examen);
  const fait = (bloc: string) => estRenseigne(blocs, bloc);
  return {
    plaintes: fait('plaintes'),
    // Les deux segments des deux yeux, comme à la finalisation (PRE-1).
    biomicroscopy: BLOCS_BIOMICROSCOPIE.every(fait),
    perimetry: fait('perimetry'),
  };
}
