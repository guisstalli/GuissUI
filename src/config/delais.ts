/**
 * Délais de l'écran, en millisecondes. Réglables au build (`NEXT_PUBLIC_*` est
 * figé dans le bundle, cf. Dockerfile) ; une valeur vide ou invalide retombe
 * sur le défaut plutôt que d'interrompre chaque appel à zéro milliseconde.
 */
export function entierPositif(
  valeur: string | undefined,
  defaut: number,
): number {
  const nombre = Number(valeur);
  return valeur && Number.isInteger(nombre) && nombre > 0 ? nombre : defaut;
}

export const DELAIS = {
  /** Appel ordinaire. Au-dessus de la limite SQL de l'API (30 s). */
  ECRAN_MS: entierPositif(process.env.NEXT_PUBLIC_DELAI_ECRAN_MS, 60_000),
  /** Fabrication d'un PDF ou d'un document. */
  PDF_MS: entierPositif(process.env.NEXT_PUBLIC_DELAI_PDF_MS, 180_000),
  /** Envoi d'un fichier depuis un réseau mobile lent. */
  TELEVERSEMENT_MS: entierPositif(
    process.env.NEXT_PUBLIC_DELAI_TELEVERSEMENT_MS,
    300_000,
  ),
  /** Réponse de l'assistant (un seul appel au modèle peut prendre 300 s). */
  IA_MS: entierPositif(process.env.NEXT_PUBLIC_DELAI_IA_MS, 600_000),
  /** Entre deux vérifications de session pendant une coupure. */
  REPRISE_SESSION_MS: entierPositif(
    process.env.NEXT_PUBLIC_DELAI_REPRISE_SESSION_MS,
    10_000,
  ),
  /** Pause de frappe avant de chercher une fiche existante. */
  RECHERCHE_DOUBLON_MS: entierPositif(
    process.env.NEXT_PUBLIC_DELAI_RECHERCHE_DOUBLON_MS,
    1_000,
  ),
} as const;
