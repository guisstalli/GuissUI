import type { JWT } from 'next-auth/jwt';

import { API_URL_INTERNE, enTetesProxyInterne } from '@/config/api-interne';
import { REGLAGES_SESSION } from '@/config/session-serveur';
import { secondesAvantReprise } from '@/utils/limite-debit';

import { avecDelai } from './delai';
import { demanderRenouvellement } from './keycloak';
import {
  ERREUR_SESSION_INDISPONIBLE,
  ERREUR_SESSION_REFUSEE,
} from './session-erreurs';

const UNE_HEURE_MS = 60 * 60 * 1000;

function expirationMs(jeton: string | undefined): number | null {
  try {
    const { exp } = JSON.parse(
      Buffer.from(jeton?.split('.')[1] ?? '', 'base64url').toString('utf8'),
    );
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export const decodeJwtExpMs = (jeton: string | undefined): number =>
  expirationMs(jeton) ?? Date.now() + UNE_HEURE_MS;

export const doitRenouveler = (jeton: Pick<JWT, 'expiresAt'>): boolean =>
  !(Date.now() < (jeton.expiresAt as number) - REGLAGES_SESSION.MARGE_S * 1000);

type Resultat =
  | {
      etat: 'renouvele';
      champs: { accessToken: string; refreshToken: string; expiresAt: number };
    }
  | { etat: 'refuse' }
  | { etat: 'indisponible'; attendreMs: number | null };

/**
 * L'API fait tourner le jeton de renouvellement et met l'ancien en liste noire.
 * Un cookie en retard (deuxième onglet, réponse perdue, route serveur qui ne
 * réécrit pas le cookie) serait donc refusé, et l'utilisateur déconnecté à tort.
 * On garde quelques minutes le résultat déjà obtenu pour ce même jeton.
 *
 * Mémoire de CE processus : suffisant tant qu'un seul conteneur sert l'écran.
 */
const enCours = new Map<string, Promise<Resultat>>();
const memoire = new Map<string, { resultat: Resultat; jusqua: number }>();

function lireMemoire(cle: string): Resultat | null {
  const maintenant = Date.now();
  memoire.forEach((entree, k) => {
    if (entree.jusqua <= maintenant) memoire.delete(k);
  });
  return memoire.get(cle)?.resultat ?? null;
}

/**
 * Un 401 est un refus. Un 400 ne l'est que si l'API met en cause le champ
 * `refresh` : Django répond aussi 400 pour un hôte non autorisé, c'est-à-dire
 * pour une erreur de configuration, qui ne dit rien du jeton.
 */
async function estRefus(reponse: Response): Promise<boolean> {
  if (reponse.status === 401) return true;
  if (reponse.status !== 400) return false;
  const corps = await reponse.json().catch(() => null);
  // `invalid_grant` : réponse OAuth du compte unique pour un jeton refusé.
  return (
    corps?.error === 'invalid_grant' || Boolean(corps?.extra?.fields?.refresh)
  );
}

type Source = JWT['source'];

const demanderALApi = (refresh: string, signal: AbortSignal) =>
  fetch(`${API_URL_INTERNE}/auth/jwt/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...enTetesProxyInterne() },
    body: JSON.stringify({ refresh }),
    signal,
  });

async function appeler(
  refreshToken: string,
  source: Source,
): Promise<Resultat> {
  try {
    return await avecDelai(
      REGLAGES_SESSION.DELAI_MS,
      async (signal): Promise<Resultat> => {
        const demander =
          source === 'keycloak' ? demanderRenouvellement : demanderALApi;
        const reponse = await demander(refreshToken, signal);

        if (reponse.ok) {
          const corps = await reponse.json();
          const access = corps.access ?? corps.access_token;
          const refresh = corps.refresh ?? corps.refresh_token;
          if (typeof access !== 'string') {
            return { etat: 'indisponible', attendreMs: null };
          }
          return {
            etat: 'renouvele',
            champs: {
              accessToken: access,
              refreshToken: refresh ?? refreshToken,
              expiresAt: decodeJwtExpMs(access),
            },
          };
        }

        console.error(
          `[auth] Renouvellement impossible : HTTP ${reponse.status}`,
        );
        if (await estRefus(reponse)) return { etat: 'refuse' };
        const secondes = secondesAvantReprise(
          reponse.headers.get('Retry-After'),
        );
        return {
          etat: 'indisponible',
          attendreMs: secondes === null ? null : secondes * 1000,
        };
      },
    );
  } catch (erreur) {
    console.error(
      '[auth] Renouvellement impossible :',
      erreur instanceof Error ? erreur.message : 'erreur inconnue',
    );
    return { etat: 'indisponible', attendreMs: null };
  }
}

async function appelerAvecReprises(
  refreshToken: string,
  essaisMax: number,
  source: Source,
): Promise<Resultat> {
  const { ATTENTE_INITIALE_MS, ATTENTE_MAX_MS } = REGLAGES_SESSION;
  let attente = ATTENTE_INITIALE_MS;

  for (let essai = 1; ; essai += 1) {
    const resultat = await appeler(refreshToken, source);
    if (resultat.etat !== 'indisponible') return resultat;

    const demandee = resultat.attendreMs;
    // Attente trop longue pour bloquer l'écran, ou essais épuisés : on rend la
    // main. L'appel suivant réessaiera, mais pas avant le délai demandé.
    if (essai >= essaisMax || (demandee ?? 0) > ATTENTE_MAX_MS) {
      return { ...resultat, attendreMs: demandee ?? ATTENTE_MAX_MS };
    }
    await new Promise((suite) =>
      setTimeout(suite, demandee ?? Math.min(attente, ATTENTE_MAX_MS)),
    );
    attente *= 2;
  }
}

function resultatPour(
  refreshToken: string,
  essaisMax: number,
  source: Source,
): Promise<Resultat> {
  const connu = lireMemoire(refreshToken);
  if (connu) return Promise.resolve(connu);

  const existant = enCours.get(refreshToken);
  if (existant) return existant;

  const tache = appelerAvecReprises(refreshToken, essaisMax, source)
    .then((resultat) => {
      const dureeMs =
        resultat.etat === 'indisponible'
          ? (resultat.attendreMs ?? 0)
          : REGLAGES_SESSION.MEMOIRE_S * 1000;
      memoire.set(refreshToken, { resultat, jusqua: Date.now() + dureeMs });
      return resultat;
    })
    .finally(() => enCours.delete(refreshToken));
  enCours.set(refreshToken, tache);
  return tache;
}

/** Renouvelle le jeton d'accès. Ne marque la session finie que sur un vrai refus. */
export async function renouvelerJeton(token: JWT): Promise<JWT> {
  const { refreshToken } = token;
  const fin = expirationMs(refreshToken);
  if (!refreshToken || (fin !== null && fin <= Date.now())) {
    return { ...token, error: ERREUR_SESSION_REFUSEE };
  }

  // Tant que le jeton d'accès sert encore, une panne ne doit pas faire attendre
  // l'écran : un seul essai, le prochain appel recommencera.
  const encoreValable = Date.now() < (token.expiresAt ?? 0);
  const resultat = await resultatPour(
    refreshToken,
    encoreValable ? 1 : REGLAGES_SESSION.ESSAIS_MAX,
    token.source,
  );

  if (resultat.etat === 'renouvele') {
    const suivant = { ...token, ...resultat.champs, error: undefined };
    // Cookie très en retard : le résultat gardé a lui-même expiré entre-temps.
    const perime =
      resultat.champs.expiresAt <= Date.now() &&
      resultat.champs.refreshToken !== refreshToken;
    return perime ? renouvelerJeton(suivant) : suivant;
  }

  if (resultat.etat === 'refuse') {
    return { ...token, error: ERREUR_SESSION_REFUSEE };
  }

  return {
    ...token,
    error: encoreValable ? undefined : ERREUR_SESSION_INDISPONIBLE,
  };
}
