import type { Session } from 'next-auth';

import { DELAIS } from '@/config/delais';

import { avecDelai } from './delai';
import {
  ERREUR_SESSION_INDISPONIBLE,
  ERREUR_SESSION_REFUSEE,
} from './session-erreurs';

export type LectureSession =
  | { etat: 'presente'; session: Session }
  | { etat: 'absente' }
  | { etat: 'indisponible' };

/**
 * Relit la session en distinguant « pas de session » de « pas de réponse ».
 *
 * `getSession` de NextAuth rend `null` dans les deux cas : une coupure de
 * quelques secondes passait pour une déconnexion.
 */
export async function lireSession(): Promise<LectureSession> {
  try {
    return await avecDelai(
      DELAIS.ECRAN_MS,
      async (signal): Promise<LectureSession> => {
        const reponse = await fetch(
          `${window.location.origin}/api/auth/session`,
          { cache: 'no-store', signal },
        );
        if (!reponse.ok) return { etat: 'indisponible' };

        const session = (await reponse.json()) as Session | null;
        if (!session?.user || session.error === ERREUR_SESSION_REFUSEE) {
          return { etat: 'absente' };
        }
        return session.error === ERREUR_SESSION_INDISPONIBLE
          ? { etat: 'indisponible' }
          : { etat: 'presente', session };
      },
    );
  } catch {
    return { etat: 'indisponible' };
  }
}

/**
 * Demande à `SessionProvider` de relire la session.
 *
 * Une fois passé à « non connecté », il ne se relit plus de lui-même et
 * `update()` ne fait rien. Il écoute en revanche les changements annoncés par
 * les autres onglets : on lui adresse la même annonce.
 */
export function relancerSessionProvider(): void {
  window.dispatchEvent(
    new StorageEvent('storage', {
      key: 'nextauth.message',
      newValue: JSON.stringify({
        event: 'session',
        data: { trigger: 'getSession' },
      }),
    }),
  );
}
