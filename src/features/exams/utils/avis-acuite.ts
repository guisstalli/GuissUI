type Oeil = 'od' | 'og' | 'odg';

/**
 * Perte avec les lunettes à partir de laquelle on fait vérifier, en dixièmes :
 * valeur de départ du réglage `alerte_correction_moins_bonne_seuil`.
 */
const SEUIL_MOINS_BON_AVEC_LUNETTES = 2;

// 0,5 n'est pas une valeur de l'échelle (Pre 12/10) : exclue des calculs.
const HORS_ECHELLE = 0.5;

const nombre = (v: unknown): number | null =>
  typeof v === 'number' && !Number.isNaN(v) ? v : null;

/** Avis NON bloquant sous une acuité : il invite à vérifier, rien de plus (C26). */
export function avisAcuite(
  valeurs: Record<string, unknown>,
  prefixe: 'avsc' | 'avac',
  oeil: Oeil,
): string | null {
  const valeur = nombre(valeurs[`${prefixe}_${oeil}`]);
  if (valeur === null) return null;
  if (valeur === HORS_ECHELLE) {
    return "0,5 n'est pas une valeur de l'échelle (exclue des calculs). Vouliez-vous 0,05 (1/20) ou 5 ?";
  }
  if (prefixe === 'avsc' || oeil === 'odg') return null;
  const sans = nombre(valeurs[`avsc_${oeil}`]);
  if (sans === null || sans === HORS_ECHELLE) return null;
  const perte = Math.round((sans - valeur) * 1000) / 1000;
  return perte >= SEUIL_MOINS_BON_AVEC_LUNETTES
    ? `${String(perte).replace('.', ',')} dixièmes de moins que sans lunettes : vérifiez que les lignes ne sont pas inversées.`
    : null;
}
