'use client';

import { Lock } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { LienAccueil } from '@/components/ui/can/lien-accueil';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { deconnecter, useUser } from '@/lib/auth';
import {
  canAccessInternalApp,
  isAdmin,
  phraseDemandeDeDroit,
} from '@/lib/authorization';
import { libelleDuDroit } from '@/lib/libelles-droits';

const boutonCx = 'h-11 w-full rounded-lg text-sm font-semibold';

function DeconnexionSeule() {
  const [echec, setEchec] = useState(false);

  return (
    <div className="space-y-3">
      {echec && (
        <p role="alert" className="text-center text-sm text-danger">
          Déconnexion impossible. Vérifiez la connexion internet, puis
          réessayez.
        </p>
      )}
      <Button
        type="button"
        className={boutonCx}
        onClick={() => {
          setEchec(false);
          deconnecter().catch(() => setEchec(true));
        }}
      >
        Se déconnecter et changer de compte
      </Button>
    </div>
  );
}

/** `droit` : code du droit qui manque, reçu de l'adresse. Inconnu, il est ignoré. */
export function AccesRefuse({ droit }: { droit?: string }) {
  const { user, isLoading } = useUser();
  const libelle = libelleDuDroit(droit);
  // Un compte sans rôle interne n'a aucune page à lui : sans déconnexion, il
  // resterait bloqué ici, chaque page interne l'y ramenant.
  const aUnEspace = isAdmin(user) || canAccessInternalApp(user);

  return (
    <AuthShell
      icone={
        <span
          aria-hidden
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
        >
          <Lock className="size-[26px]" />
        </span>
      }
      title="Vous n'avez pas accès à cette page"
      subtitle={
        <>
          {libelle && (
            <p className="mb-3 text-slate-900 dark:text-slate-100">
              Il vous manque le droit « {libelle} ».
            </p>
          )}
          <p>{phraseDemandeDeDroit(user?.role)}</p>
        </>
      }
    >
      {!isLoading &&
        (aUnEspace ? (
          <LienAccueil className={boutonCx} />
        ) : (
          <DeconnexionSeule />
        ))}
    </AuthShell>
  );
}
