/**
 * Durée à attendre après un 429, en secondes, ou `null` si elle est inconnue.
 *
 * L'en-tête `Retry-After` fait foi. Entre origines, le navigateur ne le montre
 * que si l'API l'expose (CORS) : on se replie sur la durée écrite dans le
 * message (« Disponible dans 42 secondes »).
 */
export function secondesAvantReprise(
  entete: string | null | undefined,
  message?: string,
): number | null {
  if (entete) {
    const secondes = Number(entete);
    if (Number.isFinite(secondes) && secondes >= 0) return Math.ceil(secondes);
    const date = Date.parse(entete);
    if (!Number.isNaN(date)) {
      return Math.max(0, Math.ceil((date - Date.now()) / 1000));
    }
  }
  const trouve = /(\d+)\s*sec/i.exec(message ?? '');
  return trouve ? Number(trouve[1]) : null;
}

/** « dans 42 secondes », « dans 12 minutes », « dans quelques instants ». */
export function dansCombien(secondes: number | null): string {
  if (!secondes) return 'dans quelques instants';
  if (secondes < 90)
    return `dans ${secondes} seconde${secondes > 1 ? 's' : ''}`;
  return `dans ${Math.ceil(secondes / 60)} minutes`;
}

export function messageLimite(secondes: number | null): string {
  return `Trop de demandes en peu de temps. Réessayez ${dansCombien(secondes)}.`;
}
