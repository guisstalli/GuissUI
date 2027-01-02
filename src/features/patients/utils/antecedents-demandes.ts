import type { Antecedent } from '../types/types';

/**
 * Les antécédents ont-ils été demandés ? Il faut au moins une réponse : une
 * fiche enregistrée sans rien répondre ne compte pas.
 */
export function antecedentsDemandes(
  antecedents: Antecedent | null | undefined,
): boolean {
  if (!antecedents) return false;
  const {
    has_antecedents,
    has_antecedents_medico_chirurgicaux,
    has_pathologie_ophtalmologique,
    familial,
    uses_screen,
    addiction,
  } = antecedents;
  return (
    [
      has_antecedents,
      has_antecedents_medico_chirurgicaux,
      has_pathologie_ophtalmologique,
      uses_screen,
      addiction,
    ].some((reponse) => typeof reponse === 'boolean') ||
    (familial?.length ?? 0) > 0
  );
}
