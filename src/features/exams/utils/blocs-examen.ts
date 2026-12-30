import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../types/api-schemas';

import {
  mapBiomicroscopyAnteriorApiToForm,
  mapBiomicroscopyPosteriorApiToForm,
  mapClinicalCheckChildApiToForm,
  mapConclusionApiToForm,
  mapOcularTensionApiToForm,
  mapPachymetryApiToForm,
  mapPerimetryApiToForm,
  mapPlaintesApiToForm,
  mapRefractionApiToForm,
  mapVisionBinoculaireApiToForm,
  mapVisualAcuityApiToForm,
} from './api-to-form-mappers';
import type { Valeurs } from './fusion-saisie';

/**
 * Découpage d'un examen en BLOCS : la plus petite unité que l'API sait écrire
 * seule. Le nom d'un bloc est son chemin dans le formulaire.
 */
export const BLOCS_TECHNIQUES = [
  'visualAcuity',
  'refraction',
  'ocularTension',
  'pachymetry',
] as const;

export const BLOCS_VOLET_CLINIQUE = [
  'plaintes',
  'perimetry',
  'od.bp_sg_anterieur',
  'od.bp_sg_posterieur',
  'og.bp_sg_anterieur',
  'og.bp_sg_posterieur',
] as const;

export const BLOCS_BIOMICROSCOPIE = [
  'od.bp_sg_anterieur',
  'od.bp_sg_posterieur',
  'og.bp_sg_anterieur',
  'og.bp_sg_posterieur',
] as const;

/**
 * Blocs dont l'écran vierge affirme déjà un résultat : « Aucun » symptôme,
 * segment « Normal ». Tant que personne ne les a eus sous les yeux, les
 * enregistrer inventerait un constat clinique.
 */
export const BLOCS_PREREMPLIS = ['plaintes', ...BLOCS_BIOMICROSCOPIE] as const;

export const BLOCS_CLINIQUES_ENFANT = [
  'visionBinoculaire',
  'clinicalCheck',
] as const;

export const BLOCS_ADULTE = [
  ...BLOCS_TECHNIQUES,
  ...BLOCS_VOLET_CLINIQUE,
  'conclusion',
] as const;

export const BLOCS_ENFANT = [
  ...BLOCS_TECHNIQUES,
  ...BLOCS_CLINIQUES_ENFANT,
  ...BLOCS_VOLET_CLINIQUE,
  'conclusion',
] as const;

/** Un bloc absent du serveur vaut `undefined` : jamais enregistré. */
export type BlocsServeur = Record<string, Valeurs | undefined>;

function blocsCliniques(
  clinique: ExamenAdultDetailApi['clinical_examen'],
): BlocsServeur {
  return {
    plaintes: mapPlaintesApiToForm(clinique?.plaintes),
    perimetry: mapPerimetryApiToForm(clinique?.perimetry),
    'od.bp_sg_anterieur': mapBiomicroscopyAnteriorApiToForm(
      clinique?.od?.bp_sg_anterieur,
    ),
    'od.bp_sg_posterieur': mapBiomicroscopyPosteriorApiToForm(
      clinique?.od?.bp_sg_posterieur,
    ),
    'og.bp_sg_anterieur': mapBiomicroscopyAnteriorApiToForm(
      clinique?.og?.bp_sg_anterieur,
    ),
    'og.bp_sg_posterieur': mapBiomicroscopyPosteriorApiToForm(
      clinique?.og?.bp_sg_posterieur,
    ),
    conclusion: mapConclusionApiToForm(clinique?.conclusion),
  };
}

export function blocsExamenAdulte(examen: ExamenAdultDetailApi): BlocsServeur {
  const technique = examen.technical_examen;
  return {
    visualAcuity: mapVisualAcuityApiToForm(technique?.visual_acuity),
    refraction: mapRefractionApiToForm(technique?.refraction),
    ocularTension: mapOcularTensionApiToForm(technique?.ocular_tension),
    pachymetry: mapPachymetryApiToForm(technique?.pachymetry),
    ...blocsCliniques(examen.clinical_examen),
  };
}

export function blocsExamenEnfant(examen: ExamenChildDetailApi): BlocsServeur {
  const aDesSignes =
    examen.reflet_pupillaire !== undefined || examen.fo !== undefined;
  return {
    visualAcuity: mapVisualAcuityApiToForm(examen.visual_acuity),
    refraction: mapRefractionApiToForm(examen.refraction),
    ocularTension: mapOcularTensionApiToForm(examen.ocular_tension),
    pachymetry: mapPachymetryApiToForm(examen.pachymetry),
    visionBinoculaire: mapVisionBinoculaireApiToForm(examen.vision_binoculaire),
    clinicalCheck: aDesSignes
      ? mapClinicalCheckChildApiToForm(examen)
      : undefined,
    ...blocsCliniques(examen.clinical_examen),
  };
}

// =============================================================================
// Libellés, pour la fenêtre de choix
// =============================================================================

export const LIBELLES_BLOCS: Record<string, string> = {
  visualAcuity: 'Acuité visuelle',
  refraction: 'Réfraction',
  ocularTension: 'Tension oculaire',
  pachymetry: 'Pachymétrie',
  visionBinoculaire: 'Vision binoculaire',
  clinicalCheck: "Reflet pupillaire et fond d'œil",
  plaintes: 'Plaintes',
  perimetry: 'Périmétrie',
  'od.bp_sg_anterieur': 'Segment antérieur, œil droit',
  'od.bp_sg_posterieur': 'Segment postérieur, œil droit',
  'og.bp_sg_anterieur': 'Segment antérieur, œil gauche',
  'og.bp_sg_posterieur': 'Segment postérieur, œil gauche',
  conclusion: 'Conclusion',
};

/** Mots des noms de champs, traduits un à un ; un mot inconnu est rendu tel quel. */
const MOTS: Record<string, string> = {
  od: 'œil droit',
  og: 'œil gauche',
  odg: 'deux yeux',
  avsc: 'acuité sans correction',
  avac: 'acuité avec correction',
  stade: 'stade de basse vision',
  prescrite: 'correction prescrite',
  sphere: 'sphère',
  cylinder: 'cylindre',
  axis: 'axe',
  visual: 'acuité',
  acuity: 'visuelle',
  retino: 'rétinoscopie',
  cyclo: 'sous cycloplégie',
  dp: 'distance pupillaire',
  cycloplegie: 'cycloplégie',
  cto: 'tension corrigée',
  eye: 'œil',
  symptom: 'symptômes',
  autre: 'autre précision',
  autres: 'autre précision',
  cat: 'conduite à tenir',
  vision: 'aptitude visuelle',
  diagnostic: 'diagnostics',
  cim: 'CIM',
  pbo: 'périmétrie binoculaire',
  superieure: 'supérieure',
  inferieure: 'inférieure',
  etendue: 'étendue',
  score: 'score',
  esternmen: 'Esterman',
  additionnels: 'additionnels',
  cornee: 'cornée',
  quantite: 'quantité',
  rpm: 'réflexe photomoteur',
  vitre: 'vitré',
  retine: 'rétine',
  peripherique: 'périphérique',
  vaissaux: 'vaisseaux',
  retinien: 'rétiniens',
  cd: 'rapport C/D',
  reflet: 'reflet',
  fond: 'fond',
  oeil: "d'œil",
  fo: "fond d'œil",
  detail: 'précision',
  pupillary: 'pupillaire',
  reflex: 'reflet',
  laterality: 'latéralité',
  stereoscopy: 'stéréoscopie',
  vl: 'vision de loin',
  vp: 'vision de près',
  value: '',
};

export function libelleChamp(champ: string): string {
  const texte = champ
    .split('_')
    .map((mot) => MOTS[mot] ?? mot)
    .filter(Boolean)
    .join(' ');
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export function libelleValeur(valeur: unknown): string {
  if (valeur === null || valeur === undefined || valeur === '') return 'vide';
  if (typeof valeur === 'boolean') return valeur ? 'Oui' : 'Non';
  if (typeof valeur === 'number') return String(valeur).replace('.', ',');
  if (Array.isArray(valeur)) {
    return valeur.length === 0 ? 'vide' : valeur.map(libelleValeur).join(', ');
  }
  if (typeof valeur === 'object') {
    return Object.values(valeur)
      .filter((v) => v !== null && v !== undefined && typeof v !== 'object')
      .map(libelleValeur)
      .join(' ');
  }
  // Les codes de liste (`PRESENCE_LESION`) se lisent mieux sans leurs tirets.
  const texte = String(valeur);
  return /^[A-Za-z]+(_[A-Za-z]+)+$/.test(texte)
    ? texte.replaceAll('_', ' ').toLowerCase()
    : texte;
}
