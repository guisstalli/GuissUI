/** « 12 500 F CFA ». Le montant vient de l'API en décimal (« 12500.00 »). */
export function ecrireMontant(montant: string | number): string {
  return `${Number(montant).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} F CFA`;
}

/**
 * Montant tapé par une personne. Les espaces et les points séparent les
 * milliers (« 25.000 » vaut vingt-cinq mille), la virgule les centimes. Un
 * point placé ailleurs (« 5000.00 ») est refusé : le retirer multiplierait le
 * montant. `NaN` si ce n'est pas un montant.
 */
export function lireMontant(saisie: string): number {
  const texte = saisie.replace(/\s/g, '');
  if (!/^(\d+|[1-9]\d{0,2}(\.\d{3})+)(,\d{1,2})?$/.test(texte)) return NaN;
  return Number(texte.replace(/\./g, '').replace(',', '.'));
}

/** Montant de l'API prêt à corriger dans un champ : « 12500 », « 12500,5 ». */
export const montantASaisir = (montant: string | number) =>
  String(Number(montant)).replace('.', ',');
