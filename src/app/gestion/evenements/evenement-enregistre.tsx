import { CircleCheck, ExternalLink } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import type { EventStaff } from '@/features/events/types/schemas';
import { prendreFocus } from '@/utils/prendre-focus';

interface EvenementEnregistreProps {
  event: EventStaff;
  /** Il vient d'arriver sur le site ; sinon, ce sont des modifications. */
  nouveau: boolean;
}

/** L'événement est en ligne : où le voir, où retourner. */
export function EvenementEnregistre({
  event,
  nouveau,
}: EvenementEnregistreProps) {
  return (
    <section
      aria-labelledby="titre-enregistre"
      className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <CircleCheck className="size-8 text-success" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-64">
        <h2
          id="titre-enregistre"
          ref={prendreFocus}
          tabIndex={-1}
          className="text-lg font-semibold"
        >
          {nouveau ? 'Événement planifié' : 'Modifications enregistrées'}
        </h2>
        <p className="text-sm text-muted-foreground">
          {event.titre} · {event.lieu} · visible sur la page publique
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <Link
            href={paths.events.publicDetail.getHref(event.slug)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink aria-hidden="true" />
            Voir la page publique
          </Link>
        </Button>
        <Button asChild>
          <Link href={paths.events.staff.list.getHref()}>
            Retour aux événements
          </Link>
        </Button>
      </div>
    </section>
  );
}
