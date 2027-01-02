'use client';

import { PageGardee } from '@/app/_page-gardee';
import { EditeurEvenement } from '@/app/gestion/evenements/editeur-evenement';

export default function NouvelEvenementPage() {
  return (
    <PageGardee
      titre="Événements"
      permission="events:view"
      droit="events.gestion"
    >
      <EditeurEvenement />
    </PageGardee>
  );
}
