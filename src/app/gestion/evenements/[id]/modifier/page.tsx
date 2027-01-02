'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { EditeurEvenement } from '@/app/gestion/evenements/editeur-evenement';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useEvent } from '@/features/events/api/get-event';
import type { EventStaff } from '@/features/events/types/schemas';

export default function ModifierEvenementPage() {
  return (
    <PageGardee
      titre="Événements"
      permission="events:view"
      droit="events.gestion"
    >
      <ModifierEvenement />
    </PageGardee>
  );
}

function ModifierEvenement() {
  const id = Number(useParams().id);
  const { data, isFetching, isError } = useEvent(id);
  // Le formulaire part d'une lecture fraîche, puis n'est plus remplacé : une
  // relecture en arrière-plan effacerait la saisie en cours.
  const [depart, setDepart] = useState<EventStaff | null>(null);
  useEffect(() => {
    if (data && !isFetching) setDepart((actuel) => actuel ?? data);
  }, [data, isFetching]);

  if (depart?.statut === 'planifie') return <EditeurEvenement event={depart} />;

  return (
    <Shell title="Événements">
      {depart || isError ? (
        <div className="mx-auto grid max-w-md justify-items-center gap-4 py-16 text-center">
          <h1 className="text-lg font-semibold">
            {depart
              ? `« ${depart.titre} » ne se modifie plus`
              : 'Événement introuvable'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {depart
              ? 'Un événement se modifie seulement avant son démarrage.'
              : 'Il a peut-être été supprimé, ou la connexion a échoué.'}
          </p>
          <Button asChild variant="outline">
            <Link href={paths.events.staff.list.getHref()}>
              Retour aux événements
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4" role="status" aria-label="Chargement">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-96 w-full" />
        </div>
      )}
    </Shell>
  );
}
