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
import { champVisuelRenseigne } from './examens-complementaires';

/**
 * Valeurs qui valent une mesure pour l'API à la fin de l'examen
 * (`CHAMPS_MESURES_SIMPLES`). Un Parinaud ou une distance pupillaire seuls ne
 * disent pas la mesure faite.
 */
const CHAMPS_MESURES: Record<
  (typeof BLOCS_TECHNIQUES)[number],
  readonly string[]
> = {
  visualAcuity: ['avsc_od', 'avsc_og', 'avsc_odg', 'avac_od', 'avac_og'],
  refraction: ['od_sphere', 'og_sphere', 'od_cylinder', 'og_cylinder'],
  ocularTension: ['od', 'og'],
  pachymetry: ['od', 'og'],
};

const estMesure = (
  blocs: BlocsServeur,
  bloc: keyof typeof CHAMPS_MESURES,
): boolean =>
  CHAMPS_MESURES[bloc].some(
    (champ) => typeof blocs[bloc]?.[champ] === 'number',
  );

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
      acuity: estMesure(blocs, 'visualAcuity'),
      refraction: estMesure(blocs, 'refraction'),
      tension: estMesure(blocs, 'ocularTension'),
      pachymetry: estMesure(blocs, 'pachymetry'),
    },
    clinical: {
      plaintes: fait('plaintes'),
      // Les deux segments des deux yeux, comme à la finalisation (PRE-1).
      biomicroscopy: BLOCS_BIOMICROSCOPIE.every(fait),
      // Le champ visuel est exigé d'un conducteur : un OCT ne le remplace pas.
      perimetry: examen.patient?.has_driver
        ? champVisuelRenseigne(blocs.perimetry ?? {})
        : fait('perimetry'),
      attachments: nombreFichiers > 0,
    },
    conclusion: conclusionFaite(examen),
  };
}

/** Au moins une valeur enregistrée, même annexe. */
export function entameExamenAdulte(examen: ExamenAdultDetailApi) {
  const blocs = blocsExamenAdulte(examen);
  const fait = (bloc: string) => estRenseigne(blocs, bloc);
  return {
    technical: BLOCS_TECHNIQUES.some(fait),
    clinical: BLOCS_VOLET_CLINIQUE.some(fait),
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

/** Onglets de l'étape Technique de l'enfant : « fait » si la mesure est au serveur. */
export function ongletsTechniquesEnfant(examen: ExamenChildDetailApi) {
  const blocs = blocsExamenEnfant(examen);
  return {
    acuity: estMesure(blocs, 'visualAcuity'),
    refraction: estMesure(blocs, 'refraction'),
    tension:
      estMesure(blocs, 'ocularTension') || estMesure(blocs, 'pachymetry'),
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
