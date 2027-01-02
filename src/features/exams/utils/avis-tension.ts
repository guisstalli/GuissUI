/**
 * Seuils validés par la Pre (11-13/10) pour 21 mmHg et 450 µm ; 30 mmHg est la
 * valeur de départ du réglage `alerte_tension_a_confirmer_seuil`.
 */
const TENSION_SUSPECTE = 21;
const TENSION_A_CONFIRMER = 30;
const TENSION_MAX = 60;
const CORNEE_FINE = 450;
const PACHYMETRIE_MIN = 400;

/** Avis NON bloquant : au-dessus de la borne de saisie, l'erreur suffit. */
export function avisTension(mmHg: number): string | null {
  if (mmHg <= TENSION_SUSPECTE || mmHg > TENSION_MAX) return null;
  return mmHg > TENSION_A_CONFIRMER
    ? `Au-dessus de ${TENSION_A_CONFIRMER} mmHg : reprenez la mesure pour la confirmer. Glaucome suspect.`
    : `Au-dessus de ${TENSION_SUSPECTE} mmHg : glaucome suspect.`;
}

export function avisPachymetrie(epaisseur: number): string | null {
  return epaisseur < CORNEE_FINE && epaisseur >= PACHYMETRIE_MIN
    ? `Cornée fine (moins de ${CORNEE_FINE} µm).`
    : null;
}
