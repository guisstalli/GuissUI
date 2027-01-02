/** « 12 500 F CFA ». Le montant vient de l'API en décimal (« 12500.00 »). */
export function ecrireMontant(montant: string | number): string {
  return `${Number(montant).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} F CFA`;
}

/**
 * Montant tapé par une personne. Les espaces et les points séparent les
 * milliers (« 25.000 » vaut vingt-cinq mille), la virgule les centimes.
 * `NaN` si ce n'est pas un montant.
 */
export function lireMontant(saisie: string): number {
  const texte = saisie.replace(/[\s.]/g, '').replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(texte) ? Number(texte) : NaN;
}

/** Montant de l'API prêt à corriger dans un champ : « 12500 », « 12500,5 ». */
export const montantASaisir = (montant: string | number) =>
  String(Number(montant)).replace('.', ',');
