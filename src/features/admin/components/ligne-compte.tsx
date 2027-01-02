'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/components/ui/notifications';
import { paths } from '@/config/paths';
import { initiales, pastilleDuRole } from '@/lib/apparence-role';
import { getRoleLabel, ROLES } from '@/lib/authorization';
import { administre, estCompteSupprime, nomDuCompte } from '@/lib/comptes';
import { cn } from '@/lib/utils';

import { useToggleActive } from '../api/toggle-active';
import type { UserListItem } from '../types/schemas';

/** Désactiver ou réactiver, avec la question dans la ligne. */
function ActiverOuNon({ compte, nom }: { compte: UserListItem; nom: string }) {
  const { addNotification } = useNotifications();
  const [doute, setDoute] = useState(false);
  const actif = compte.is_active;
  const geste = actif ? 'Désactiver' : 'Réactiver';
  const { mutate, isPending } = useToggleActive({
    onSuccess: () => {
      setDoute(false);
      addNotification({
        type: 'success',
        title: actif ? 'Compte désactivé' : 'Compte réactivé',
      });
    },
  });

  if (!doute) {
    return (
      <Button
        variant="outline"
        className="min-w-24"
        aria-label={`${geste} le compte de ${nom}`}
        onClick={() => setDoute(true)}
      >
        {geste}
      </Button>
    );
  }
  return (
    <span
      role="group"
      aria-label={`${geste} le compte de ${nom}`}
      className="inline-flex flex-wrap items-center gap-2"
    >
      {geste} ce compte ?
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() => setDoute(false)}
      >
        {actif ? 'Non, garder' : 'Non'}
      </Button>
      <Button
        variant={actif ? 'destructive' : 'default'}
        disabled={isPending}
        onClick={() => mutate({ id: compte.id, is_active: !actif })}
      >
        {geste}
      </Button>
    </span>
  );
}

interface LigneCompteProps {
  compte: UserListItem;
  /** Personne connectée. */
  moi: { id: string; role: string };
  /** Elle gère des comptes ; sinon la ligne est en lecture. */
  gere: boolean;
  /** Il ne reste qu'un super-utilisateur actif. */
  dernierSuper: boolean;
  onGerer: () => void;
}

export function LigneCompte({
  compte,
  moi,
  gere,
  dernierSuper,
  onGerer,
}: LigneCompteProps) {
  const nom = nomDuCompte(compte);
  const aMoi = String(compte.id) === moi.id;
  const supprime = estCompteSupprime(compte);
  const administrable = gere && administre(moi.role, compte.role) && !supprime;
  // Un super-utilisateur règle aussi l'accès aux autres applications des
  // comptes de son rang, le sien compris.
  const ouvreLaFiche =
    administrable || (gere && moi.role === ROLES.SUPERUSER && !supprime);

  return (
    <div className="grid grid-cols-[32px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-2.5 text-sm lg:grid-cols-[32px_minmax(0,1fr)_150px_100px_minmax(0,auto)]">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 items-center justify-center rounded-full text-xs font-semibold',
          pastilleDuRole(compte.role),
        )}
      >
        {initiales(nom === compte.email ? '' : nom, compte.email)}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold">{nom}</span>
        {!supprime && nom !== compte.email && (
          <span className="block truncate text-xs text-muted-foreground">
            {compte.email}
          </span>
        )}
      </span>
      <span className="col-start-2 flex gap-2 lg:contents">
        <span>
          <Badge
            className={cn('border-transparent', pastilleDuRole(compte.role))}
            variant="outline"
          >
            {getRoleLabel(compte.role)}
          </Badge>
        </span>
        <span>
          <Badge variant={compte.is_active ? 'succes' : 'neutre'}>
            {compte.is_active ? 'Actif' : 'Désactivé'}
          </Badge>
        </span>
      </span>
      {gere && (
        <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] lg:col-start-auto lg:justify-end">
          {!administrable && !supprime && (
            <span className="text-muted-foreground">
              {!aMoi
                ? 'Géré par un super-utilisateur'
                : dernierSuper && moi.role === ROLES.SUPERUSER
                  ? 'Votre compte · dernier super-utilisateur'
                  : 'Votre compte'}
            </span>
          )}
          {administrable && (
            <>
              <Link
                href={paths.administration.permissions.getHref(compte.id)}
                aria-label={`Droits de ${nom}`}
                className="cible inline-flex items-center text-primary underline underline-offset-2"
              >
                Droits
              </Link>
              <Link
                href={paths.admin.depart.getHref(compte.id)}
                aria-label={`Procédure de départ de ${nom}`}
                className="cible inline-flex items-center text-text-secondary underline underline-offset-2"
              >
                Départ
              </Link>
            </>
          )}
          {ouvreLaFiche && (
            <Button
              variant="outline"
              aria-label={`Gérer le compte de ${nom}`}
              onClick={onGerer}
            >
              Gérer
            </Button>
          )}
          {administrable && <ActiverOuNon compte={compte} nom={nom} />}
        </span>
      )}
    </div>
  );
}
