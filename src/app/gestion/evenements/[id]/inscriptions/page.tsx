'use client';

import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useEvent } from '@/features/events/api/get-event';
import { useEventStats } from '@/features/events/api/get-inscriptions';
import { JaugeEvenement } from '@/features/events/components/jauge-evenement';
import { TableInscrits } from '@/features/events/components/table-inscrits';
import type { EventStaff } from '@/features/events/types/schemas';
import { etatDe, publicDe, quandDe } from '@/features/events/utils/libelles';

export default function InscritsPage() {
  return (
    <PageGardee
      titre="Événements"
      permission="events:view"
      droit="events.gestion"
    >
      <Inscrits eventId={Number(useParams().id)} />
    </PageGardee>
  );
}

function Inscrits({ eventId }: { eventId: number }) {
  const { data: event, isPending, refetch } = useEvent(eventId);

  return (
    <Shell title="Événements">
      <div className="flex flex-col gap-4">
        <Link
          href={paths.events.staff.list.getHref()}
          className="inline-flex min-h-6 w-fit items-center gap-1.5 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour aux événements
        </Link>

        {isPending ? (
          <div role="status">
            <span className="sr-only">Chargement de l&apos;événement</span>
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : !event ? (
          <Bandeau
            ton="anormal"
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
            }
          >
            L&apos;événement n&apos;a pas pu être chargé.
          </Bandeau>
        ) : (
          <>
            <Resume event={event} />
            <TableInscrits
              eventId={eventId}
              enCours={event.statut === 'en_cours'}
            />
          </>
        )}
      </div>
    </Shell>
  );
}

/** L'événement et ses quatre compteurs. */
function Resume({ event }: { event: EventStaff }) {
  const { data: stats } = useEventStats(event.id);
  const etat = etatDe(event);
  const cible = publicDe(event);
  const enCours = event.statut === 'en_cours';
  // Dans l'API, `inscrits` ne compte que les personnes pas encore pointées.
  const inscrits = stats && stats.inscrits + stats.presents + stats.absents;

  return (
    <>
      <section
        aria-labelledby="titre-evenement"
        className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:px-5"
      >
        <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={etat.variante}>{etat.libelle}</Badge>
            <Badge variant={cible.variante}>{cible.libelle}</Badge>
          </div>
          <h2 id="titre-evenement" className="text-lg font-semibold">
            {event.titre}
          </h2>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
              {quandDe(event)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {event.lieu}
            </span>
          </div>
        </div>
        {stats && (enCours || event.statut === 'termine') ? (
          <JaugeEvenement
            className="w-full sm:w-64"
            libelle="Présents"
            ton="presents"
            valeur={stats.presents}
            total={inscrits ?? 0}
            precision={enCours ? `${stats.inscrits} à pointer` : undefined}
          />
        ) : (
          inscrits !== undefined &&
          event.capacite_max !== null && (
            <JaugeEvenement
              className="w-full sm:w-64"
              libelle="Inscrits"
              valeur={inscrits}
              total={event.capacite_max}
            />
          )
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Chiffre
          valeur={inscrits}
          libelle="Inscrits"
          sousTexte={
            event.capacite_max === null
              ? 'sans limite de places'
              : `sur ${event.capacite_max} places`
          }
        />
        <Chiffre
          valeur={stats?.presents}
          libelle="Présents"
          sousTexte="pointés à l'arrivée"
        />
        <Chiffre
          valeur={stats && (enCours ? stats.inscrits : 0)}
          libelle="À pointer"
          sousTexte="inscrits pas encore arrivés"
        />
        <Chiffre
          valeur={stats?.absents}
          libelle="Absents"
          sousTexte="non pointés à la clôture"
        />
      </div>
    </>
  );
}
