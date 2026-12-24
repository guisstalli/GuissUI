import type { OAuthConfig } from 'next-auth/providers/oauth';

import { API_URL_INTERNE, enTetesProxyInterne } from '@/config/api-interne';
import { KEYCLOAK } from '@/config/keycloak-serveur';
import { REGLAGES_SESSION } from '@/config/session-serveur';

import { avecDelai } from './delai';
import { COMPTE_NON_HABILITE, SERVICE_INDISPONIBLE } from './erreurs-connexion';

interface Identite {
  sub: string;
  email?: string;
}

const point = (nom: string) =>
  `${KEYCLOAK.ISSUER}/protocol/openid-connect/${nom}`;

const formulaire = (
  champs: Record<string, string>,
  signal: AbortSignal,
): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: KEYCLOAK.CLIENT_ID, ...champs }),
  signal,
});

export const demanderRenouvellement = (
  refreshToken: string,
  signal: AbortSignal,
) =>
  fetch(
    point('token'),
    formulaire(
      { grant_type: 'refresh_token', refresh_token: refreshToken },
      signal,
    ),
  );

/**
 * Ferme la session du compte unique. Sans cela, « Se connecter » rouvrirait
 * aussitôt le même compte, sans mot de passe, sur un poste partagé.
 */
export async function fermerSession(refreshToken: string): Promise<void> {
  try {
    const { ok, status } = await avecDelai(
      REGLAGES_SESSION.DELAI_MS,
      (signal) =>
        fetch(
          point('logout'),
          formulaire({ refresh_token: refreshToken }, signal),
        ),
    );
    if (!ok) console.error(`[auth] Compte unique non fermé : HTTP ${status}`);
  } catch {
    console.error('[auth] Compte unique non fermé : service injoignable');
  }
}

/**
 * Le jeton dit QUI se connecte ; seule l'API dit s'il a un compte ici et avec
 * quel rôle. Aucun rôle n'est lu dans le jeton.
 */
async function lireCompte(accessToken: string, identite: Identite) {
  const refus = (motif: string) => ({
    id: identite.sub,
    role: '',
    refus: motif,
  });
  try {
    return await avecDelai(REGLAGES_SESSION.DELAI_MS, async (signal) => {
      const reponse = await fetch(`${API_URL_INTERNE}/auth/me/`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...enTetesProxyInterne(),
        },
        signal,
      });
      if (reponse.status === 401 || reponse.status === 403) {
        return refus(COMPTE_NON_HABILITE);
      }
      if (!reponse.ok) return refus(SERVICE_INDISPONIBLE);
      const compte = await reponse.json();
      const nom = [compte.profile?.first_name, compte.profile?.last_name]
        .filter(Boolean)
        .join(' ');
      return {
        id: String(compte.id),
        email: compte.email as string,
        name: nom || (compte.email as string),
        role: compte.role as string,
      };
    });
  } catch {
    return refus(SERVICE_INDISPONIBLE);
  }
}

/** Client public : aucun secret dans l'application, le code est lié par PKCE. */
export const fournisseurKeycloak = (): OAuthConfig<Identite> => ({
  id: 'keycloak',
  name: 'Compte unique',
  type: 'oauth',
  issuer: KEYCLOAK.ISSUER,
  wellKnown: `${KEYCLOAK.ISSUER}/.well-known/openid-configuration`,
  clientId: KEYCLOAK.CLIENT_ID,
  client: { token_endpoint_auth_method: 'none' },
  authorization: { params: { scope: 'openid email profile' } },
  checks: ['pkce', 'state', 'nonce'],
  idToken: true,
  profile: (identite, jetons) =>
    lireCompte(jetons.access_token ?? '', identite),
});
