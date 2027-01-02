'use client';

import { KeyRound } from 'lucide-react';

import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner';
import { phraseDemandeDeDroit } from '@/lib/authorization';
import { resumerDroits } from '@/lib/libelles-droits';

import { useMyPermissions } from '../api/get-my-permissions';

import { CarteProfil } from './carte-profil';

/** Ce que le serveur accorde à la personne, jamais un texte écrit par rôle. */
export function MesDroits({
  role,
  className,
}: {
  role: string;
  className?: string;
}) {
  const { data, isPending, isFetching, refetch } = useMyPermissions();

  return (
    <CarteProfil
      icone={KeyRound}
      couleur="bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
      titre="Mes droits"
      sousTitre={
        data?.is_superuser ? "Tous les droits d'office, sans groupe" : undefined
      }
      className={className}
      pied={
        <p className="text-[13px] text-muted-foreground">
          {phraseDemandeDeDroit(role)}
        </p>
      }
    >
      {data ? (
        <dl className="grid gap-x-6 px-5 py-2 md:grid-cols-2">
          {resumerDroits(data.permissions).map(({ famille, resume }) => (
            <div
              key={famille}
              className="grid gap-x-3 border-b py-2 text-sm sm:grid-cols-[150px_minmax(0,1fr)]"
            >
              <dt className="font-semibold">{famille}</dt>
              <dd>{resume}</dd>
            </div>
          ))}
        </dl>
      ) : isPending ? (
        <div role="status" className="flex items-center gap-3 p-5 text-sm">
          <Spinner size="sm" />
          Lecture de vos droits…
        </div>
      ) : (
        <div role="alert" className="flex flex-wrap items-center gap-3 p-5">
          <p className="text-sm">
            Vos droits n&apos;ont pas pu être lus. Ce n&apos;est pas un refus.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Réessayer
          </Button>
        </div>
      )}
    </CarteProfil>
  );
}
