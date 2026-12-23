import { DELAIS } from '@/config/delais';
import { env } from '@/config/env';

import { api } from './api-client';
import { avecDelai } from './delai';

const EN_TETE = 'Idempotency-Key';

/** Vrai si l'API répond, quel que soit le code. Sans jeton : on teste l'accès. */
async function apiJoignable(headers: Record<string, string>): Promise<boolean> {
  try {
    await avecDelai(DELAIS.ECRAN_MS, (signal) =>
      fetch(`${env.API_URL}/auth/me/`, { headers, cache: 'no-store', signal }),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * L'API refuse-t-elle l'en-tête lui-même ?
 *
 * Entre origines, une API qui ne le déclare pas dans `CORS_ALLOW_HEADERS` fait
 * échouer l'appel AVANT l'envoi, avec la même erreur qu'une coupure réseau. On
 * ne conclut que si l'appel échoue avec l'en-tête, réussit sans, puis échoue
 * encore avec : une coupure passagère ne doit pas faire renvoyer sans clé une
 * fiche qui est peut-être déjà créée.
 */
async function enTeteRefuseParApi(): Promise<boolean> {
  const avec = { [EN_TETE]: 'verification' };
  return (
    !(await apiJoignable(avec)) &&
    (await apiJoignable({})) &&
    !(await apiJoignable(avec))
  );
}

/** POST portant un identifiant d'envoi ; reste compatible avec une API qui l'ignore. */
export async function posterUneFois<T>(
  url: string,
  donnees: unknown,
  cle: string,
): Promise<T> {
  try {
    return await api.post<T>(url, donnees, { headers: { [EN_TETE]: cle } });
  } catch (erreur) {
    if (erreur instanceof TypeError && (await enTeteRefuseParApi())) {
      return api.post<T>(url, donnees);
    }
    throw erreur;
  }
}
