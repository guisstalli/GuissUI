'use client';

import { LoaderCircle, Lock, TriangleAlert } from 'lucide-react';
import { type ComponentType, type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { useUser } from '@/lib/auth';
import { phraseDemandeDeDroit } from '@/lib/authorization';
import { libelleDuDroit } from '@/lib/libelles-droits';
import { cn } from '@/utils/cn';

import { LienAccueil } from './lien-accueil';

/** Les trois états d'une page dont le droit n'est pas (encore) acquis. */
function Etat({
  icone: Icone,
  couleur,
  tourne = false,
  titre,
  children,
  ...attributs
}: {
  icone: ComponentType<{ className?: string }>;
  couleur: string;
  tourne?: boolean;
  titre: string;
  children?: ReactNode;
  role: 'status' | 'alert';
}) {
  return (
    <div
      {...attributs}
      className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 py-8 text-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-11 items-center justify-center rounded-full',
          couleur,
        )}
      >
        <Icone className={cn('size-5', tourne && 'motion-safe:animate-spin')} />
      </span>
      <p className="text-base font-semibold text-foreground">{titre}</p>
      {children}
    </div>
  );
}

export function EtatVerificationDroits() {
  return (
    <Etat
      role="status"
      icone={LoaderCircle}
      couleur="bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
      tourne
      titre="Vérification de vos droits…"
    />
  );
}

/** `droit` : code du droit qui manque ; il est nommé s'il est connu. */
export function EtatAccesRefuse({ droit }: { droit?: string }) {
  const { user } = useUser();
  const libelle = libelleDuDroit(droit);

  return (
    <Etat
      role="alert"
      icone={Lock}
      couleur="bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
      titre="Vous n'avez pas accès à cette page"
    >
      {libelle && (
        <p className="text-sm">Il vous manque le droit « {libelle} ».</p>
      )}
      <p className="text-sm text-muted-foreground">
        {phraseDemandeDeDroit(user?.role)}
      </p>
      <LienAccueil />
    </Etat>
  );
}

/** Une panne n'est pas un refus : le dire, et laisser réessayer. */
export function EtatErreurDroits({
  onReessayer,
}: {
  onReessayer: () => Promise<unknown>;
}) {
  const [essais, setEssais] = useState(0);
  const [enCours, setEnCours] = useState(false);

  const reessayer = async () => {
    setEssais((n) => n + 1);
    setEnCours(true);
    await onReessayer();
    setEnCours(false);
  };

  return (
    <Etat
      role="alert"
      icone={TriangleAlert}
      couleur="bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300"
      titre="Impossible de vérifier vos droits"
    >
      <p className="text-sm">
        Le serveur ne répond pas. Ce n&apos;est pas un refus.
      </p>
      <Button type="button" onClick={reessayer} disabled={enCours}>
        Réessayer
      </Button>
      <p role="status" className="text-xs text-muted-foreground">
        {essais > 0 && `Nouvel essai lancé (${essais})`}
      </p>
    </Etat>
  );
}
