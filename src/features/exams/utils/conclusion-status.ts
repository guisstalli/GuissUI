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

/** Information donnée au médecin : conclusion validée mais jamais visée (pas un blocage). */
export const LIBELLE_A_VISER = 'À viser par un médecin';

/** Libellé d'une conclusion déjà validée, modifiée depuis (D39). */
export const LIBELLE_A_REVALIDER = 'Conclusion à revalider par un médecin';

/** Message de l'info-bulle tant que l'examen ne peut pas être terminé (D39). */
export const MESSAGE_CONCLUSION_A_VALIDER =
  'La conclusion doit être validée par un médecin';

/** Message de l'info-bulle de l'ordonnance tant que la conclusion n'est pas validée. */
export const MESSAGE_ORDONNANCE_SANS_CONCLUSION =
  'La conclusion sera omise tant qu’elle n’est pas validée';

/**
 * Vrai si la conclusion est préparée mais pas encore validée par un médecin.
 * Le serveur décide seul : on ne se fie qu'à `statut_validation`. Tant qu'elle
 * l'est, l'examen n'est pas conclu : ni certificat ni aptitude ne sort.
 */
export function conclusionEstAValider(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  return conclusion?.statut_validation === 'a_valider';
}

/**
 * Conclusion « à viser » : validée (rien n'est invalidé, les sorties restent
 * possibles) mais écrite par la saisie et jamais visée par un médecin. L'API
 * le calcule (`a_viser`) : l'écran ne le devine pas d'après `valide_par`.
 */
export function conclusionAViser(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  return conclusion?.a_viser === true;
}

/** Une conclusion déjà visée est repassée « à valider » (mesure modifiée depuis). */
export function conclusionARevalider(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  return (
    conclusionEstAValider(conclusion) &&
    conclusion?.valide_par !== null &&
    conclusion?.valide_par !== undefined
  );
}

/** Le bouton « Valider la conclusion » est proposé à un médecin dans ces deux cas. */
export function conclusionAttendValidation(
  conclusion: ConclusionApi | null | undefined,
): boolean {
  return conclusionEstAValider(conclusion) || conclusionAViser(conclusion);
}

export function estMedecin(role: string | null | undefined): boolean {
  return role === 'DOCTEUR' || role === 'SUPERUSER';
}

/** « Validée par Dr X le 16/12/2026 », ou `null` si rien à afficher. Le nom est celui de l'API, sans « Dr » ajouté ici. */
export function libelleValidation(
  conclusion: ConclusionApi | null | undefined,
): string | null {
  if (!conclusion?.valide_le && !conclusion?.valide_par) return null;
  const nom = conclusion.valide_par?.nom_affiche.trim() ?? '';
  const date = conclusion.valide_le
    ? new Date(conclusion.valide_le).toLocaleDateString('fr-FR')
    : '';
  return `Validée${nom ? ` par ${nom}` : ''}${date ? ` le ${date}` : ''}`;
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
  if (estMedecin(role)) return 'valider';
  return 'sauvegarder';
}

export const LIBELLE_ACTION_CONCLUSION: Record<ActionConclusion, string> = {
  preparer: 'Préparer la conclusion',
  valider: 'Valider la conclusion',
  sauvegarder: 'Sauvegarder',
};

/**
 * D39 : l'API refuse de terminer un examen dont la conclusion n'est pas validée
 * (400 `conclusion_non_validee`). Renvoie le message à afficher, ou `null` si
 * l'erreur est d'une autre nature.
 */
export function extraireConclusionNonValidee(erreur: unknown): string | null {
  if (typeof erreur !== 'object' || erreur === null || !('data' in erreur)) {
    return null;
  }
  const data = (erreur as { data: unknown }).data;
  if (typeof data !== 'object' || data === null) return null;
  const { code, detail } = data as { code?: unknown; detail?: unknown };
  if (code !== 'conclusion_non_validee') return null;
  return typeof detail === 'string' && detail
    ? detail
    : MESSAGE_CONCLUSION_A_VALIDER;
}
