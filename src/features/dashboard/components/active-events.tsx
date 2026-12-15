import Link from 'next/link';

import { cn } from '@/lib/utils';

import type { EvenementEnCours } from '../types/schemas';

interface ActiveEventsProps {
  events: EvenementEnCours[];
}

function PresenceProgress({
  presents,
  inscrits,
}: {
  presents: number;
  inscrits: number;
}) {
  const pct = inscrits > 0 ? Math.round((presents / inscrits) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {presents} / {inscrits} présents
        </span>
        <span>{pct}%</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden bg-muted"
        role="progressbar"
        aria-label={`Présence : ${presents} sur ${inscrits}`}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            'h-full transition-all',
            pct >= 75 ? 'bg-success' : pct >= 40 ? 'bg-warning' : 'bg-primary',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ActiveEvents({ events }: ActiveEventsProps) {
  if (events.length === 0) {
    return (
      <p className="border-t border-border-strong py-6 text-sm text-muted-foreground">
        Aucun événement en cours.
      </p>
    );
  }

  return (
    <ul className="grid gap-x-12 border-t border-border-strong sm:grid-cols-2">
      {events.map((event) => (
        <li key={event.id} className="border-b border-border">
          <Link
            href={`/gestion/evenements/${event.id}/inscriptions`}
            className="block space-y-2 py-3 hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <p className="text-sm font-semibold leading-snug text-foreground">
              {event.titre}
            </p>
            <p className="text-xs text-muted-foreground">
              {event.lieu} · {event.inscrits} inscrits
            </p>
            <PresenceProgress
              presents={event.presents}
              inscrits={event.inscrits}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
