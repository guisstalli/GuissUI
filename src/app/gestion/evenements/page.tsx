'use client';

import { CalendarRange, ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Segments } from '@/components/ui/segments/segments';
import { Skeleton } from '@/components/ui/skeleton';
import { TruncationNotice } from '@/components/ui/truncation-notice/truncation-notice';
import { paths } from '@/config/paths';
import { LIEN_JOURNEES } from '@/config/site-public';
import { useAllStaffEvents } from '@/features/events/api/get-all-staff-events';
import {
  type Filtre,
  FILTRES,
  lireFiltre,
  repartir,
  resumer,
} from '@/features/events/utils/filtres-evenements';

import { LigneEvenement } from './ligne-evenement';

export default function EvenementsPage() {
  return (
    <PageGardee
      titre="Événements"
      permission="events:view"
      droit="events.gestion"
    >
      <Evenements />
    </PageGardee>
  );
}

function Evenements() {
  const router = useRouter();
  // L'adresse garde le filtre : on peut la partager, et y revenir.
  const filtre = lireFiltre(useSearchParams().get('statut'));
  const { data, isPending, isError, refetch } = useAllStaffEvents();
  const listes = repartir(data?.results ?? []);
  const events = listes[filtre];

  const choisir = (suivant: Filtre) =>
    router.replace(
      suivant === 'tous'
        ? paths.events.staff.list.getHref()
        : `${paths.events.staff.list.getHref()}?statut=${suivant}`,
      { scroll: false },
    );

  return (
    <Shell title="Événements">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Dépistages</h2>
            <p role="status" className="text-sm text-muted-foreground">
              {data && resumer(listes)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild>
              <Link
                href={LIEN_JOURNEES}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink aria-hidden="true" />
                Page publique
              </Link>
            </Button>
            <Button asChild>
              <Link href={paths.events.staff.create.getHref()}>
                <Plus aria-hidden="true" />
                Nouvel événement
              </Link>
            </Button>
          </div>
        </div>

        <Segments
          libelle="Filtrer par état"
          valeur={filtre}
          onChange={choisir}
          options={FILTRES.map((option) => ({
            ...option,
            compte: data ? listes[option.valeur].length : undefined,
          }))}
        />

        <TruncationNotice
          shown={data?.results.length ?? 0}
          total={data?.count}
        />

        {isPending ? (
          <div className="grid gap-3" role="status">
            <span className="sr-only">Chargement des événements</span>
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 rounded-xl" />
            ))}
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
            Les événements n&apos;ont pas pu être chargés.
          </Bandeau>
        ) : events.length === 0 ? (
          <EtatVide
            icone={CalendarRange}
            className="rounded-xl border border-border bg-card"
            action={
              filtre !== 'tous' && (
                <Button variant="outline" onClick={() => choisir('tous')}>
                  Voir tous les événements
                </Button>
              )
            }
          >
            {filtre === 'tous'
              ? 'Aucun événement.'
              : 'Aucun événement dans cet état.'}
          </EtatVide>
        ) : (
          <ul className="flex flex-col gap-3">
            {events.map((event) => (
              <LigneEvenement key={event.id} event={event} />
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
