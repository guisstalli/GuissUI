import { dansCombien } from '@/utils/limite-debit';

/**
 * NextAuth ne transmet au navigateur que le TEXTE de l'erreur levée par
 * `authorize`. Ces codes disent la cause sans exposer de détail technique.
 */
const LIMITE = 'LIMITE_ATTEINTE:';
export const SERVICE_INDISPONIBLE = 'SERVICE_INDISPONIBLE';
export const COMPTE_NON_HABILITE = 'COMPTE_NON_HABILITE';

export const codeLimite = (secondes: number | null): string =>
  `${LIMITE}${secondes ?? ''}`;

export function messageErreurConnexion(code: string): string {
  if (code.startsWith(LIMITE)) {
    const secondes = Number(code.slice(LIMITE.length)) || null;
    return `Trop de tentatives de connexion. Réessayez ${dansCombien(secondes)}.`;
  }
  if (code === SERVICE_INDISPONIBLE) {
    return 'Le service de connexion est momentanément indisponible. Réessayez dans quelques instants.';
  }
  if (code === COMPTE_NON_HABILITE) {
    return "Ce compte n'a pas accès à l'application. Demandez l'accès à un administrateur.";
  }
  if (code.startsWith('OAuth') || code === 'Callback') {
    return "La connexion n'a pas abouti. Réessayez.";
  }
  return 'Adresse ou mot de passe incorrect. Vérifiez les deux, puis réessayez. Mot de passe perdu ? Cliquez sur « Mot de passe oublié ? ».';
}
