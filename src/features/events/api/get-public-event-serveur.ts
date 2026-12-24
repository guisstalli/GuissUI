import { API_URL_INTERNE, enTetesProxyInterne } from '@/config/api-interne';
import { clientEnv } from '@/config/env';

import { type EventPublic, EventPublicSchema } from '../types/event-public';

const DELAI_MS = 3000;
const FRAICHEUR_S = 60;
const CHEMIN_IMAGE = '/events/images/';

/**
 * La journée lue par le SERVEUR Next.js, pour l'aperçu d'un lien partagé.
 * Tout échec rend `null` : l'aperçu est un confort, la page doit s'ouvrir.
 */
export async function getPublicEventServeur(
  slug: string,
): Promise<EventPublic | null> {
  try {
    const reponse = await fetch(
      `${API_URL_INTERNE}/events/public/${encodeURIComponent(slug)}/`,
      {
        headers: { Accept: 'application/json', ...enTetesProxyInterne() },
        next: { revalidate: FRAICHEUR_S },
        signal: AbortSignal.timeout(DELAI_MS),
      },
    );
    if (!reponse.ok) return null;
    const lu = EventPublicSchema.safeParse(await reponse.json());
    return lu.success ? lu.data : null;
  } catch {
    return null;
  }
}

/**
 * L'API compose ses adresses avec l'hôte qui l'appelle. Appelée par le réseau
 * interne, elle rendrait une image que WhatsApp ne peut pas ouvrir.
 */
export function imageDePartage(url: string): string {
  const debut = url.indexOf(CHEMIN_IMAGE);
  return debut === -1 ? url : `${clientEnv.API_URL}${url.slice(debut)}`;
}
