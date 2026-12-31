'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { paths } from '@/config/paths';
import { signIn } from '@/lib/auth';
import { messageErreurConnexion } from '@/lib/erreurs-connexion';

interface ConnexionCompteUniqueProps {
  /** Vrai quand le mot de passe de l'application n'est plus proposé. */
  seule: boolean;
}

export function ConnexionCompteUnique({ seule }: ConnexionCompteUniqueProps) {
  const parametres = useSearchParams();
  const [enCours, setEnCours] = useState(false);
  const dejaOuvert = useRef(false);
  const erreur = parametres.get('error');

  const continuer = useCallback(async () => {
    setEnCours(true);
    try {
      // `callbackUrl` : page demandée avant la connexion, posée par le middleware.
      await signIn('keycloak', {
        callbackUrl:
          parametres.get('returnTo') ??
          parametres.get('callbackUrl') ??
          paths.dashboard.getHref(),
      });
    } catch {
      setEnCours(false);
    }
  }, [parametres]);

  // Seul moyen de connexion : inutile de demander un clic. Après une erreur, on
  // reste ici pour l'afficher, sinon le navigateur tournerait en boucle.
  useEffect(() => {
    if (!seule || erreur || dejaOuvert.current) return;
    dejaOuvert.current = true;
    void continuer();
  }, [seule, erreur, continuer]);

  return (
    <div className="space-y-4">
      {erreur && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300"
        >
          {messageErreurConnexion(erreur)}
        </div>
      )}
      <Button
        type="button"
        onClick={continuer}
        disabled={enCours}
        className="h-11 w-full rounded-lg text-sm font-semibold"
      >
        {enCours ? 'Ouverture…' : 'Continuer avec mon compte Guiss'}
      </Button>
      {!seule && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          ou avec le mot de passe de l&apos;application
        </p>
      )}
    </div>
  );
}
