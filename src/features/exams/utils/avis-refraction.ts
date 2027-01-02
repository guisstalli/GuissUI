/** Valeurs de départ des réglages `alerte_acuite_myopie_*` et `alerte_anisometropie_seuil`. */
const ACUITE_MYOPIE_MIN = 10;
const MYOPIE_SEUIL = 3;
const ANISOMETROPIE_SEUIL = 2;

type Valeurs = Record<string, unknown>;

const nombre = (v: unknown): number | null =>
  typeof v === 'number' && !Number.isNaN(v) ? v : null;

/** Quart de dioptrie le plus proche, arrondi comme l'API (un demi s'éloigne de zéro). */
const auQuart = (v: number): number =>
  (Math.sign(v) * Math.round(Math.abs(v) * 4)) / 4;

export const ecrireDioptries = (v: number): string =>
  `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2).replace('.', ',')}`;

/** Ce que l'API enregistrera quand ce n'est pas tout à fait ce qui est tapé. */
export function noteDioptries(
  valeur: unknown,
  mesure: 'sphere' | 'cylindre',
): string | null {
  const v = nombre(valeur);
  if (v === null) return null;
  const quart = auQuart(v);
  if (mesure === 'cylindre' && quart > 0) {
    return `Sera enregistré ${ecrireDioptries(-quart)} (le cylindre est toujours négatif).`;
  }
  return quart !== v ? `Sera arrondi à ${ecrireDioptries(quart)}.` : null;
}

/** Sphère plus la moitié du cylindre, sur les valeurs telles qu'enregistrées. */
function equivalentSpherique(refraction: Valeurs, oeil: 'od' | 'og') {
  const sphere = nombre(refraction[`${oeil}_sphere`]);
  const cylindre = nombre(refraction[`${oeil}_cylinder`]);
  if (sphere === null || cylindre === null) return null;
  return auQuart(sphere) - Math.abs(auQuart(cylindre)) / 2;
}

/** Avis NON bloquant : l'acuité sans lunettes ne va pas avec la myopie mesurée. */
export function avisMyopie(
  refraction: Valeurs,
  acuite: Valeurs,
  oeil: 'od' | 'og',
  enfant = false,
): string | null {
  const eq = equivalentSpherique(refraction, oeil);
  const sans = nombre(acuite[`avsc_${oeil}`]);
  if (eq === null || sans === null) return null;
  if (sans < ACUITE_MYOPIE_MIN || eq > -MYOPIE_SEUIL) return null;
  const constat = `${sans}/10 sans correction avec une myopie d'au moins ${MYOPIE_SEUIL} D`;
  // L'accommodation surestime la myopie d'un enfant : ce n'est pas forcément
  // une faute de saisie.
  return enfant
    ? `${constat} évoque une réfraction sans cycloplégique : vérifiez, refaites-la sous cycloplégique si besoin.`
    : `${constat} : vérifiez l'acuité et la réfraction.`;
}

/** Avis NON bloquant : les deux yeux diffèrent beaucoup. */
export function avisAnisometropie(refraction: Valeurs): string | null {
  const od = equivalentSpherique(refraction, 'od');
  const og = equivalentSpherique(refraction, 'og');
  if (od === null || og === null) return null;
  const ecart = Math.abs(od - og);
  return ecart >= ANISOMETROPIE_SEUIL
    ? `Écart de ${String(Math.round(ecart * 100) / 100).replace('.', ',')} D entre les deux yeux : vérifiez que les valeurs ne sont pas inversées.`
    : null;
}
