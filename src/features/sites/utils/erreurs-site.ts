import type { Site } from '../types';

const comparable = (texte: string) => texte.trim().toLocaleUpperCase('fr');

/** Le code est unique dans l'API, sites inactifs compris : dire qui l'a pris. */
export function erreursSite(
  { nom, code }: { nom: string; code: string },
  autres: readonly Site[],
): { nom?: string; code?: string } {
  const pris = autres.find((s) => comparable(s.code) === comparable(code));
  return {
    nom: !nom.trim()
      ? 'Écrivez le nom du site.'
      : autres.some((s) => comparable(s.libelle) === comparable(nom))
        ? 'Ce site existe déjà.'
        : undefined,
    code: !code.trim()
      ? 'Écrivez le code du site.'
      : pris
        ? `Ce code est déjà pris par ${pris.libelle}${pris.is_active ? '.' : ' (inactif).'}`
        : undefined,
  };
}
