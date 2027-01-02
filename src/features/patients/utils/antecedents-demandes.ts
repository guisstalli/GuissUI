import type { Antecedent } from '../types/types';

type Questions = Partial<
  Pick<
    Antecedent,
    | 'has_antecedents'
    | 'has_antecedents_medico_chirurgicaux'
    | 'has_pathologie_ophtalmologique'
    | 'addiction'
  >
>;

/**
 * Réponse donnée à une question, ou `null`. Avant l'étape Antécédents, « Non
 * renseigné » à la question générale enregistrait « non » aux trois autres,
 * sans les poser : sans réponse générale, un « non » ne prouve donc rien.
 */
export const reponseDonnee = (
  antecedents: Questions,
  question: keyof Questions,
): boolean | null => {
  const valeur = antecedents[question] ?? null;
  return valeur === false && typeof antecedents.has_antecedents !== 'boolean'
    ? null
    : valeur;
};

/**
 * Les antécédents ont-ils été demandés ? Il faut au moins une réponse : une
 * fiche enregistrée sans rien répondre ne compte pas.
 */
export function antecedentsDemandes(
  antecedents: Antecedent | null | undefined,
): boolean {
  if (!antecedents) return false;
  return (
    (
      [
        'has_antecedents',
        'has_antecedents_medico_chirurgicaux',
        'has_pathologie_ophtalmologique',
        'addiction',
      ] as const
    ).some((question) => reponseDonnee(antecedents, question) !== null) ||
    typeof antecedents.uses_screen === 'boolean' ||
    (antecedents.familial?.length ?? 0) > 0
  );
}
