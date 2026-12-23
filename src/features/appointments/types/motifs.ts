/**
 * Motifs proposés à la prise de rendez-vous publique. La `valeur` part à
 * l'API ; le `libelle` est ce que lit le visiteur.
 */
export type RaisonVisite = 'premiere' | 'suivi' | 'examen';

export const RAISONS_VISITE: readonly {
  cle: RaisonVisite;
  titre: string;
  detail: string;
  /** Motif envoyé ; vide quand il reste un examen à choisir. */
  motif: string;
}[] = [
  {
    cle: 'premiere',
    titre: 'Première visite',
    detail: 'Vous n’êtes jamais venu au centre.',
    motif: 'Consultation nouveau malade',
  },
  {
    cle: 'suivi',
    titre: 'Visite de suivi',
    detail: 'Vous êtes déjà patient du centre.',
    motif: 'Consultation ancien malade',
  },
  {
    cle: 'examen',
    titre: 'Un examen précis',
    detail: 'Un médecin vous l’a demandé.',
    motif: '',
  },
];

/** Choix « Autre » : le motif est alors écrit par le visiteur. */
export const EXAMEN_AUTRE = 'Autre';

export const EXAMENS: readonly { valeur: string; libelle: string }[] = [
  { valeur: 'Réfraction / correction', libelle: 'Réfraction' },
  { valeur: 'Champ visuel', libelle: 'Champ visuel' },
  { valeur: 'OCT', libelle: 'OCT' },
  { valeur: 'Bilan orthoptique', libelle: 'Bilan orthoptique' },
  { valeur: 'Topographie cornéenne', libelle: 'Topographie cornéenne' },
  { valeur: 'Tonométrie / pachymétrie', libelle: 'Tonométrie' },
  { valeur: 'Test des couleurs', libelle: 'Test des couleurs' },
  { valeur: 'V3M', libelle: 'V3M' },
  { valeur: 'Lancaster', libelle: 'Lancaster' },
  { valeur: 'Électrophysiologie', libelle: 'Électrophysiologie' },
  { valeur: 'Meibographie', libelle: 'Meibographie' },
  { valeur: EXAMEN_AUTRE, libelle: 'Autre' },
];

/** Longueur acceptée par l'API pour un motif. */
export const MOTIF_LONGUEUR_MAX = 255;
