/**
 * Couleurs des graphiques : une série garde la même couleur sur tous les
 * écrans. À passer telles quelles à Recharts (`fill={COULEUR_SERIE.enfant}`).
 * Le texte d'un graphique reste à l'encre, jamais à la couleur d'une série.
 */
export const COULEUR_SERIE = {
  adulte: 'var(--serie-adulte)',
  enfant: 'var(--serie-enfant)',
  conducteur: 'var(--serie-conducteur)',
  autre: 'var(--serie-autre)',
  bon: 'var(--serie-bon)',
  moyen: 'var(--serie-moyen)',
  surveiller: 'var(--serie-surveiller)',
  grave: 'var(--serie-grave)',
} as const;
