import type { ExamenAdditionel } from '../types/schemas';

/** Titre fixe : il permet de retrouver et de compter ces résultats. */
export const TITRE_OCT = 'OCT maculaire';

const MESURES_CHAMP_VISUEL = [
  'limite_superieure',
  'limite_inferieure',
  'limite_temporale_droit',
  'limite_temporale_gauche',
  'etendue_horizontal',
  'score_esternmen',
] as const;

type Valeurs = Record<string, unknown>;

/** Rang de chaque examen montré à l'écran, -1 s'il n'existe pas encore. */
export function rangerExamens(liste: readonly ExamenAdditionel[]) {
  const texte = (e: ExamenAdditionel) => e.type_valeur === 'text';
  const oct = liste.findIndex((e) => texte(e) && e.titre === TITRE_OCT);
  const autre = liste.findIndex((e, i) => texte(e) && i !== oct);
  return {
    oct,
    autre,
    /** Ajoutés avec l'ancien écran, plusieurs ou typés : lus, jamais réécrits. */
    anciens: liste.filter((_, i) => i !== oct && i !== autre),
  };
}

/**
 * Liste avec le texte d'un examen changé, sans toucher aux autres. Un examen
 * dont il ne reste rien quitte la liste.
 */
export function poserExamen(
  liste: readonly ExamenAdditionel[],
  rang: number,
  examen: { titre: string; value: string },
  garder: boolean,
): ExamenAdditionel[] {
  if (rang < 0) {
    return garder
      ? [...liste, { type_valeur: 'text', options: [], ...examen }]
      : [...liste];
  }
  return garder
    ? liste.map((e, i) => (i === rang ? { ...e, ...examen } : e))
    : liste.filter((_, i) => i !== rang);
}

export const champVisuelRenseigne = (perimetrie: Valeurs): boolean =>
  ((perimetrie.pbo as unknown[] | undefined)?.length ?? 0) > 0 ||
  MESURES_CHAMP_VISUEL.some((champ) => typeof perimetrie[champ] === 'number');

export const compterExamens = (perimetrie: Valeurs): number =>
  (champVisuelRenseigne(perimetrie) ? 1 : 0) +
  ((perimetrie.examens_additionnels as unknown[] | undefined)?.length ?? 0);
