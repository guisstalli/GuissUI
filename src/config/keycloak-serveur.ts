/**
 * Connexion par le compte unique, lue par le SERVEUR Next.js à l'exécution.
 *
 * `legacy` (défaut) : mot de passe de l'application, rien ne change.
 * `dual` : les deux connexions sont proposées. `keycloak` : compte unique seul.
 * Même vocabulaire que `AUTH_BACKEND_MODE` côté API, à régler ensemble.
 */
const MODES = ['legacy', 'dual', 'keycloak'] as const;
export type ModeConnexion = (typeof MODES)[number];

const mode = (process.env.AUTH_MODE || 'legacy').trim().toLowerCase();
const issuer = (process.env.KEYCLOAK_ISSUER ?? '').trim().replace(/\/+$/, '');

if (!MODES.includes(mode as ModeConnexion)) {
  throw new Error(`AUTH_MODE invalide : « ${mode} » (${MODES.join(', ')}).`);
}
if (mode !== 'legacy' && !issuer) {
  throw new Error('AUTH_MODE dual ou keycloak exige KEYCLOAK_ISSUER.');
}

export const MODE_CONNEXION = mode as ModeConnexion;

export const KEYCLOAK = {
  ISSUER: issuer,
  CLIENT_ID: process.env.KEYCLOAK_CLIENT_ID || 'guiss-ui',
  /** Page où chacun gère son mot de passe et son second facteur. */
  COMPTE_URL: `${issuer}/account`,
} as const;

export const keycloakActif = MODE_CONNEXION !== 'legacy';
export const motDePasseActif = MODE_CONNEXION !== 'keycloak';
