'use client';

import type { Session } from 'next-auth';
import {
  SessionContext,
  type SessionContextValue,
  useSession,
} from 'next-auth/react';
import {
  type Context,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { DELAIS } from '@/config/delais';

import { lireSession, relancerSessionProvider } from './session-navigateur';

// Typé optionnel par NextAuth pour les composants serveur ; toujours défini ici.
const Contexte = SessionContext as Context<SessionContextValue | undefined>;

/**
 * À placer sous `SessionProvider` : une coupure ne vaut pas déconnexion.
 *
 * NextAuth relit la session à chaque retour sur l'onglet et annonce
 * « unauthenticated » si le serveur ne répond pas. La garde démontait alors la
 * page, et la saisie en cours avec elle. Ici, tous les composants gardent la
 * dernière session connue tant que le serveur n'a pas CONFIRMÉ sa fin.
 */
export function SessionConservee({ children }: { children: ReactNode }) {
  const contexte = useSession();
  const { data, status } = contexte;
  const derniere = useRef<Session | null>(null);
  const [finConfirmee, setFinConfirmee] = useState(false);

  useEffect(() => {
    if (status !== 'authenticated') return;
    derniere.current = data;
    setFinConfirmee(false);
  }, [status, data]);

  useEffect(() => {
    if (status !== 'unauthenticated' || !derniere.current) return;
    let arrete = false;
    let minuterie: ReturnType<typeof setTimeout> | undefined;

    const verifier = async () => {
      const { etat } = await lireSession();
      if (arrete) return;
      if (etat === 'absente') {
        derniere.current = null;
        setFinConfirmee(true);
        return;
      }
      if (etat === 'presente') relancerSessionProvider();
      minuterie = setTimeout(verifier, DELAIS.REPRISE_SESSION_MS);
    };
    void verifier();

    return () => {
      arrete = true;
      clearTimeout(minuterie);
    };
  }, [status]);

  const conservee =
    status === 'unauthenticated' && !finConfirmee ? derniere.current : null;
  const valeur = useMemo<SessionContextValue>(
    () =>
      conservee
        ? { update: contexte.update, data: conservee, status: 'authenticated' }
        : contexte,
    [conservee, contexte],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
