import type { ConclusionApi } from '@/features/exams/types/api-schemas';

/**
 * A conclusion is only "complete" once a clinician has actually filled at
 * least one of its content fields. Metadata (`id`, `created`, `modified`) is
 * ignored — the backend may persist an empty conclusion row alongside the
 * clinical exam without any clinical content yet.
 */
export function hasFilledConclusion(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  if (!conclusion) return false;

  const hasText = (value: string | null | undefined): boolean =>
    typeof value === 'string' && value.trim().length > 0;

  return (
    hasText(conclusion.vision) ||
    hasText(conclusion.cat) ||
    hasText(conclusion.traitement) ||
    hasText(conclusion.observation) ||
    (conclusion.diagnostic_cim_11?.length ?? 0) > 0
  );
}

/** Libellé du statut d'une conclusion préparée par l'agent de saisie (PRE-8). */
export const LIBELLE_A_VALIDER = 'À valider par un médecin';

/**
 * Vrai si la conclusion est préparée mais pas encore validée par un médecin.
 * Tant qu'elle l'est, l'examen n'est pas conclu : aucun certificat ni aucune
 * aptitude ne sort. La décision revient au serveur ; ceci ne fait que
 * l'afficher et masquer ce qu'il refuserait de toute façon.
 */
export function conclusionEstAValider(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  return (
    hasFilledConclusion(conclusion) &&
    conclusion?.statut_validation === 'a_valider'
  );
}

export type ActionConclusion = 'preparer' | 'valider' | 'sauvegarder';

/**
 * Ce que le bouton de la conclusion fait pour ce rôle : l'agent de saisie
 * PRÉPARE, un médecin (ou le SUPERUSER) VALIDE ; tout autre rôle garde un
 * enregistrement simple. Le serveur décide du statut d'après l'auteur de
 * l'écriture, jamais d'après ce libellé.
 */
export function actionConclusionPourRole(
  role: string | null | undefined,
): ActionConclusion {
  if (role === 'DATA_ENTRY') return 'preparer';
  if (role === 'DOCTEUR' || role === 'SUPERUSER') return 'valider';
  return 'sauvegarder';
}

export const LIBELLE_ACTION_CONCLUSION: Record<ActionConclusion, string> = {
  preparer: 'Préparer la conclusion',
  valider: 'Valider la conclusion',
  sauvegarder: 'Sauvegarder',
};
