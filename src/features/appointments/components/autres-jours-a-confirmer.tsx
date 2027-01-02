'use client';

import Link from 'next/link';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { aujourdhui, dateLongue } from '@/utils/dates-fr';

import { useRdvList } from '../api/get-rdv-list';

interface AutresJoursAConfirmerProps {
  /** Jour affiché : il n'est pas rappelé. */
  jour: string;
  lienDuJour: (jour: string) => string;
}

/** Maximum servi par l'API en une page. */
const LIMITE = 200;

/** Demandes en attente aux autres dates : la journée affichée ne les montre pas. */
export function AutresJoursAConfirmer({
  jour,
  lienDuJour,
}: AutresJoursAConfirmerProps) {
  const { data, isLoadingError, refetch } = useRdvList({
    statut: 'en_attente',
    date_from: aujourdhui(),
    limit: LIMITE,
  });
  if (isLoadingError) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Réessayer
          </Button>
        }
      >
        Les demandes des autres jours n&apos;ont pas pu être chargées : il y en
        a peut-être à confirmer.
      </Bandeau>
    );
  }

  const parJour = new Map<string, number>();
  for (const { date } of data?.results ?? []) {
    if (date !== jour) parJour.set(date, (parJour.get(date) ?? 0) + 1);
  }
  // La liste va du jour le plus proche au plus lointain.
  const nonLues = data ? data.count - data.results.length : 0;
  if (parJour.size === 0 && nonLues <= 0) return null;

  return (
    <nav
      aria-label="Autres jours à confirmer"
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-muted-foreground"
    >
      <span>À confirmer les autres jours :</span>
      {[...parJour].map(([date, nombre]) => (
        <Link
          key={date}
          href={lienDuJour(date)}
          className="inline-flex min-h-6 items-center text-primary underline-offset-4 hover:underline"
        >
          {dateLongue(date)} ({nombre})
        </Link>
      ))}
      {nonLues > 0 && (
        <span>
          {nonLues > 1
            ? `${nonLues} demandes plus lointaines ne sont pas comptées.`
            : "1 demande plus lointaine n'est pas comptée."}
        </span>
      )}
    </nav>
  );
}
