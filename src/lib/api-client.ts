import { getSession, signOut } from 'next-auth/react';

import { useNotifications } from '@/components/ui/notifications';
import { DELAIS } from '@/config/delais';
import { env } from '@/config/env';
import { extractErrorMessage, extractErrorTitle } from '@/types/api';
import { messageLimite, secondesAvantReprise } from '@/utils/limite-debit';

import { DelaiDepasseError, avecDelai } from './delai';
import { traiterRefusDAcces } from './refus-acces';
import { ERREUR_SESSION_REFUSEE } from './session-erreurs';
import { lireSession } from './session-navigateur';

type ParamValue = string | number | boolean | undefined | null;

type RequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  cookie?: string;
  params?: Record<string, ParamValue>;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
  accessToken?: string;
  isFormData?: boolean;
  /** Si true, ne pas afficher de toast pour les erreurs */
  silentErrors?: boolean;
  /** Si true, un 403 ne déclenche pas la notification globale « Accès refusé » : l'erreur garde le message du serveur. */
  silentForbidden?: boolean;
  /** Codes de statut HTTP à ignorer silencieusement (retourne l'erreur sans toast) */
  silentStatusCodes?: number[];
  /** Permet à l'appelant d'interrompre la requête (bouton « Arrêter »). */
  signal?: AbortSignal;
  /** Délai maximal de l'appel. Défaut : `DELAIS.ECRAN_MS`, ou `TELEVERSEMENT_MS` pour un fichier. */
  delaiMs?: number;
};

/**
 * Construit une URL avec les query params pour l'API Django
 * Gère correctement les booléens, les valeurs undefined/null, et les chaînes vides
 */
function buildUrlWithParams(
  url: string,
  params?: RequestOptions['params'],
): string {
  if (!params) return url;

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    // Ignorer undefined, null et chaînes vides
    if (value === undefined || value === null || value === '') {
      return;
    }

    // Convertir les booléens en string
    if (typeof value === 'boolean') {
      searchParams.set(key, value.toString());
    } else {
      searchParams.set(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  if (!queryString) return url;

  return `${url}?${queryString}`;
}

// Get access token from next-auth session (client-side)
async function getAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  const session = await getSession();

  // Check if session has an error (e.g., RefreshAccessTokenError)
  if (session?.error === ERREUR_SESSION_REFUSEE) {
    // Token refresh failed, sign out the user and redirect to default signin
    await signOut({ callbackUrl: '/auth/login' });
    return null;
  }

  return session?.accessToken ?? null;
}

// Create a separate function for getting server-side cookies that can be imported where needed
export function getServerCookies(): Promise<string> {
  if (typeof window !== 'undefined') return Promise.resolve('');

  // Dynamic import next/headers only on server-side
  return import('next/headers').then(({ cookies }) => {
    try {
      const cookieStore = cookies();
      return cookieStore
        .getAll()
        .map((c) => `${c.name}=${c.value}`)
        .join('; ');
    } catch (error) {
      console.error('Failed to access cookies:', error);
      return '';
    }
  });
}

// Handle 401 Unauthorized — sign out and redirect to login
async function handleUnauthorized() {
  if (typeof window !== 'undefined') {
    useNotifications.getState().addNotification({
      type: 'error',
      title: 'Session expirée',
      message: 'Votre session a expiré. Veuillez vous reconnecter.',
    });
    // Sign out and redirect to default signin page
    await signOut({ callbackUrl: '/auth/login' });
  }
}

/**
 * Que faire d'un 401 ? L'API ne dit pas si la session est finie ou si l'écran a
 * envoyé un jeton périmé (voire aucun : `getSession` rend `null` aussi bien pour
 * « pas de session » que pour « serveur injoignable »). On relit donc la session
 * avant de déconnecter : une déconnexion à tort fait perdre la saisie en cours.
 *
 * Rend le jeton avec lequel rejouer l'appel, ou `null` si la session est finie.
 */
async function jetonApresRefus(
  jetonRefuse: string | null,
): Promise<string | null> {
  const lecture = await lireSession();

  if (lecture.etat === 'indisponible') {
    const { notifications, addNotification } = useNotifications.getState();
    const title = 'Connexion interrompue';
    // Une page lance plusieurs appels : une seule annonce suffit.
    if (!notifications.some((n) => n.title === title)) {
      addNotification({ type: 'warning', title, message: CONNEXION_COUPEE });
    }
    throw new ApiError(CONNEXION_COUPEE, 503);
  }

  const jeton =
    lecture.etat === 'presente' ? (lecture.session.accessToken ?? null) : null;
  return jeton !== jetonRefuse ? jeton : null;
}

/** Relue après chaque refus : voir `refus-acces.ts`. */
export const ADRESSE_MES_CAPACITES = '/users/me/capabilities/';

const CONNEXION_COUPEE =
  'Votre session est conservée et votre saisie reste à l’écran. Réessayez dans quelques instants.';

// Custom error class with status
class ApiError extends Error {
  status: number;

  /**
   * Corps brut de la reponse d'erreur.
   *
   * Sans lui, un refus qui PORTE une information exploitable la perdait : le
   * 409 « examen deja ouvert aujourd'hui » renvoie l'identifiant de l'examen
   * a REPRENDRE, et l'interface ne pouvait que signaler l'erreur au lieu de
   * proposer la sortie.
   */
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export type { ApiError };

// Handle API errors and extract error message
async function handleApiError(
  response: Response,
  silent = false,
): Promise<never> {
  let message = response.statusText;
  let title = 'Erreur';
  let corps: unknown;

  // `clone()` d'abord : le corps ne se lit qu'une fois, et si le JSON echoue
  // (page HTML d'un proxy, corps vide) on perdrait toute information.
  const copie = response.clone();

  try {
    const errorData = await response.json();
    corps = errorData;

    // Utiliser les fonctions d'extraction pour parser l'erreur
    message = extractErrorMessage(errorData);
    title = extractErrorTitle(errorData, response.status);
  } catch {
    // Repli sur le texte brut : mieux vaut un corps illisible qu'aucun corps.
    try {
      const texte = await copie.text();
      if (texte) corps = texte;
    } catch {
      // Corps definitivement inexploitable : on garde statusText.
    }
  }

  if (response.status === 429) {
    title = 'Limite atteinte';
    message = messageLimite(
      secondesAvantReprise(response.headers.get('Retry-After'), message),
    );
  }

  // Only show notification if not silent
  if (!silent && typeof window !== 'undefined') {
    useNotifications.getState().addNotification({
      type: 'error',
      title,
      message,
    });
  }

  throw new ApiError(message, response.status, corps);
}

async function fetchApi<T>(
  url: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', isFormData, silentErrors, signal } = options;
  const delaiMs =
    options.delaiMs ?? (isFormData ? DELAIS.TELEVERSEMENT_MS : DELAIS.ECRAN_MS);

  try {
    return await avecDelai(
      delaiMs,
      (signalBorne) => executer<T>(url, { ...options, signal: signalBorne }),
      signal,
    );
  } catch (erreur) {
    // Une lecture en échec se voit à l'écran. Un enregistrement sans réponse,
    // non : il a peut-être abouti, il faut le dire.
    if (
      erreur instanceof DelaiDepasseError &&
      method !== 'GET' &&
      !silentErrors &&
      typeof window !== 'undefined'
    ) {
      useNotifications.getState().addNotification({
        type: 'error',
        title: 'Pas de réponse du serveur',
        message: erreur.message,
      });
    }
    throw erreur;
  }
}

async function executer<T>(url: string, options: RequestOptions): Promise<T> {
  const {
    method = 'GET',
    headers = {},
    body,
    cookie,
    params,
    cache = 'no-store',
    next,
    accessToken: providedToken,
    isFormData = false,
    silentErrors = false,
    silentForbidden = false,
    silentStatusCodes = [],
    signal,
  } = options;

  // Get cookies from the request when running on server
  let cookieHeader = cookie;
  if (typeof window === 'undefined' && !cookie) {
    cookieHeader = await getServerCookies();
  }

  // Get access token for Authorization header
  const accessToken = providedToken ?? (await getAccessToken());

  const fullUrl = buildUrlWithParams(`${env.API_URL}${url}`, params);

  const envoyer = (jeton: string | null) => {
    // Prepare headers - don't set Content-Type for FormData (browser will set it with boundary)
    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
      ...headers,
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    };

    // Only set Content-Type for non-FormData requests
    if (!isFormData) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    return fetch(fullUrl, {
      method,
      headers: requestHeaders,
      body: isFormData
        ? (body as BodyInit)
        : body
          ? JSON.stringify(body)
          : undefined,
      credentials: 'include',
      cache,
      next,
      signal,
    });
  };

  let response = await envoyer(accessToken);

  // Un 401 garantit que rien n'a été exécuté : rejouer est sans risque.
  if (
    response.status === 401 &&
    typeof window !== 'undefined' &&
    !providedToken
  ) {
    const nouveauJeton = await jetonApresRefus(accessToken);
    if (nouveauJeton) response = await envoyer(nouveauJeton);
  }

  // Handle 401 Unauthorized — sign out and redirect to login
  if (response.status === 401) {
    await handleUnauthorized();
    throw new Error('Unauthorized');
  }

  // Un refus peut venir de droits retirés entre-temps : on les relit. La
  // relecture elle-même ne se relit pas.
  if (
    response.status === 403 &&
    typeof window !== 'undefined' &&
    url !== ADRESSE_MES_CAPACITES
  ) {
    void traiterRefusDAcces({ silencieux: silentForbidden });
  }
  // `silentForbidden` : l'appelant affiche lui-même le message du serveur.
  if (response.status === 403 && !silentForbidden) {
    throw new ApiError('Forbidden', 403);
  }

  // Handle other errors
  if (!response.ok) {
    // Check if this status code should be handled silently
    const shouldBeSilent =
      silentErrors || silentStatusCodes.includes(response.status);
    await handleApiError(response, shouldBeSilent);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const api = {
  get<T>(url: string, options?: RequestOptions): Promise<T> {
    return fetchApi<T>(url, { ...options, method: 'GET' });
  },
  post<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return fetchApi<T>(url, { ...options, method: 'POST', body });
  },
  put<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return fetchApi<T>(url, { ...options, method: 'PUT', body });
  },
  patch<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return fetchApi<T>(url, { ...options, method: 'PATCH', body });
  },
  delete<T>(url: string, options?: RequestOptions): Promise<T> {
    return fetchApi<T>(url, { ...options, method: 'DELETE' });
  },
  // Special method for file uploads (FormData)
  upload<T>(
    url: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<T> {
    return fetchApi<T>(url, {
      ...options,
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },
};
