'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { aujourdhui, dateLongue, plusJours } from '@/utils/dates-fr';

import { useRdvConfig } from '../api/get-config';
import { useJoursFermes } from '../api/get-jours-fermes';
import { useRdvPeriode } from '../api/get-rdv-du-jour';
import type { RendezVous } from '../types/schemas';
import { formatSlot } from '../utils/format';
import { LIBELLES_STATUT } from '../utils/journee';
import { grilleSemaine } from '../utils/semaine';
import { nomPatient } from '../utils/statuts';

const COULEURS: Record<RendezVous['statut'], string> = {
  en_attente: 'border-l-warning bg-warning-subtle text-warning',
  confirme: 'border-l-info bg-info-subtle text-info',
  present: 'border-l-success bg-success-subtle text-success',
  absent: 'border-l-border-strong bg-surface-muted text-text-secondary',
  annule: 'border-l-danger bg-danger-subtle text-danger',
};

interface SemaineRdvProps {
  lundi: string;
  /** Adresse de la journée : on y confirme et on y pointe. */
  lienDuJour: (jour: string) => string;
  navigation: ReactNode;
}

/** La semaine en grille, heure par heure. Un clic ouvre la journée. */
export function SemaineRdv({ lundi, lienDuJour, navigation }: SemaineRdvProps) {
  const { data, isPending, isError, refetch } = useRdvPeriode(
    lundi,
    plusJours(lundi, 6),
  );
  const config = useRdvConfig();
  const joursFermes = useJoursFermes();
  const { jours, heures } = grilleSemaine({
    lundi,
    rendezVous: data ?? [],
    config: config.data,
    joursFermes: joursFermes.data,
  });
  const ceJour = aujourdhui();

  return (
    <section
      aria-labelledby="titre-semaine"
      className="rounded-xl border border-border bg-card p-4 shadow-sm sm:px-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-semaine" className="text-[15px] font-semibold">
          Semaine du{' '}
          {dateLongue(lundi, { annee: true }).split(' ').slice(1).join(' ')}
        </h2>
        {navigation}
      </div>

      {isPending ? (
        <div role="status">
          <span className="sr-only">Chargement de la semaine</span>
          <Skeleton className="h-96" />
        </div>
      ) : isError ? (
        <Bandeau
          ton="anormal"
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          }
        >
          Les rendez-vous n&apos;ont pas pu être chargés. Ce n&apos;est pas une
          semaine vide.
        </Bandeau>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-border">
          <table className="w-full min-w-[720px] table-fixed border-collapse text-xs">
            <caption className="sr-only">
              Rendez-vous de la semaine, par jour et par heure
            </caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="w-[60px] bg-surface-subtle p-2 text-left"
                >
                  <span className="sr-only">Heure</span>
                </th>
                {jours.map(({ date, libelle, ferme }) => (
                  <th
                    key={date}
                    scope="col"
                    className={cn(
                      'border-l border-border p-0 text-center font-medium',
                      date === ceJour
                        ? 'bg-info-subtle font-semibold text-info'
                        : 'bg-surface-subtle text-text-secondary',
                    )}
                  >
                    <Link
                      href={lienDuJour(date)}
                      aria-label={`Ouvrir la journée du ${dateLongue(date)}`}
                      className="block px-1 py-2 hover:underline focus-visible:-outline-offset-2"
                    >
                      {libelle}
                      {date === ceJour && ' · aujourd’hui'}
                      {ferme && ' · fermé'}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heures.map(({ libelle, cases }) => (
                <tr key={libelle} className="border-t border-border">
                  <th
                    scope="row"
                    className="h-[52px] bg-surface-subtle px-2 py-1 text-left align-top font-normal tabular-nums text-muted-foreground"
                  >
                    {libelle}
                  </th>
                  {cases.map((rendezVous, rang) => (
                    <td
                      key={jours[rang].date}
                      className={cn(
                        'border-l border-border p-1 align-top',
                        jours[rang].ferme && 'bg-surface-muted',
                      )}
                    >
                      {rendezVous.map((rdv) => (
                        <Link
                          key={rdv.id}
                          href={lienDuJour(rdv.date)}
                          className={cn(
                            'mb-1 block rounded-md border-l-[3px] px-2 py-1 font-medium leading-4 last:mb-0 hover:underline',
                            COULEURS[rdv.statut],
                          )}
                        >
                          <span className="tabular-nums">
                            {formatSlot(rdv.heure_debut)}
                          </span>{' '}
                          {nomPatient(rdv)}
                          <span className="sr-only">
                            , {LIBELLES_STATUT[rdv.statut]}
                          </span>
                        </Link>
                      ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
