'use client';

import { Calendar, ExternalLink, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { CarteEvenement } from '@/app/gestion/evenements/carte-evenement';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { TruncationNotice } from '@/components/ui/truncation-notice/truncation-notice';
import { paths } from '@/config/paths';
import { LIEN_JOURNEES } from '@/config/site-public';
import { useAllStaffEvents } from '@/features/events/api/get-all-staff-events';
import {
  FILTRES,
  type Filtre,
  lireFiltre,
  repartir,
} from '@/features/events/utils/filtres-evenements';
import { cn } from '@/lib/utils';

/** L'adresse garde le filtre : on peut la partager, et y revenir. */
function noterDansAdresse(filtre: Filtre): void {
  const url = new URL(window.location.href);
  url.searchParams.set('statut', filtre);
  window.history.replaceState(null, '', url);
}

export default function GestionEvenementsPage() {
  const searchParams = useSearchParams();
  const [filtre, setFiltre] = useState<Filtre>(() =>
    lireFiltre(searchParams.get('statut')),
  );
  const [recherche, setRecherche] = useState('');
  const { data, isLoading, isError, refetch } = useAllStaffEvents();
  const listes = repartir(data?.results ?? [], recherche);
  const events = listes[filtre];

  return (
    <Shell title="Événements">
      <div className="flex flex-1 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-foreground">Événements</h1>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" asChild>
              <Link
                href={LIEN_JOURNEES}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                Page publique
              </Link>
            </Button>
            <Button asChild>
              <Link href={paths.events.staff.create.getHref()}>
                <Plus className="size-4" aria-hidden="true" />
                Nouvel événement
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filtrer les événements"
            className="flex max-w-full flex-wrap gap-1 rounded-xl bg-muted p-1"
          >
            {FILTRES.map(({ valeur, libelle }) => (
              <button
                type="button"
                key={valeur}
                aria-pressed={filtre === valeur}
                onClick={() => {
                  setFiltre(valeur);
                  noterDansAdresse(valeur);
                }}
                className={cn(
                  'h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  filtre === valeur
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {libelle}
                {data && (
                  <span className="ml-1.5 text-xs tabular-nums">
                    {listes[valeur].length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Chercher un événement"
              placeholder="Titre ou lieu"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </div>

        <TruncationNotice
          shown={data?.results.length ?? 0}
          total={data?.count}
        />

        {isLoading && (
          <div className="grid gap-4" role="status" aria-label="Chargement">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        )}
        {isError && (
          <div
            role="alert"
            className="grid justify-items-center gap-3 rounded-xl border border-border py-16"
          >
            <p className="font-semibold">
              Les événements n’ont pas pu être chargés.
            </p>
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          </div>
        )}
        {data && events.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-border py-16 text-center">
            <Calendar
              className="text-muted-foreground/40 mx-auto mb-3 size-10"
              aria-hidden="true"
            />
            <p className="font-semibold text-muted-foreground">
              {recherche.trim()
                ? 'Aucun événement ne correspond dans cette liste'
                : 'Aucun événement dans cette liste'}
            </p>
          </div>
        )}
        {events.length > 0 && (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,500px),1fr))] gap-4">
            {events.map((event) => (
              <CarteEvenement key={event.id} event={event} />
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
