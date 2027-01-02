import { Calendar, MapPin } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { useEventStats } from '@/features/events/api/get-inscriptions';
import { JaugeEvenement } from '@/features/events/components/jauge-evenement';
import type { EventStaff } from '@/features/events/types/schemas';
import {
  etatDe,
  nombreInscrits,
  publicDe,
  quandDe,
} from '@/features/events/utils/libelles';
import { cn } from '@/lib/utils';
import { jourCourt, moisCourt } from '@/utils/dates-fr';

import { EventActions } from './event-actions-menu';

const PASTILLES: Record<EventStaff['statut'], string> = {
  planifie: 'bg-info-subtle text-info',
  en_cours: 'bg-success-subtle text-success',
  termine: 'bg-surface-muted text-text-secondary',
  annule: 'bg-surface-muted text-text-secondary',
};

/** Un événement par ligne : date, état, public, lieu, remplissage, gestes. */
export function LigneEvenement({ event }: { event: EventStaff }) {
  const etat = etatDe(event);
  const cible = publicDe(event);
  const titre = `titre-evenement-${event.id}`;

  return (
    <li
      aria-labelledby={titre}
      className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-card p-4 shadow-sm md:grid-cols-[52px_minmax(0,1fr)_200px_auto]"
    >
      {/* La date est aussi écrite en toutes lettres dans la ligne. */}
      <div
        aria-hidden="true"
        className={cn(
          'flex flex-col items-center self-start rounded-lg py-1.5 leading-tight md:self-center',
          PASTILLES[event.statut],
        )}
      >
        <b className="text-lg tabular-nums">
          {jourCourt(event.date_event).numero}
        </b>
        <span className="text-xs">{moisCourt(event.date_event)}</span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={etat.variante}>{etat.libelle}</Badge>
          <Badge variant={cible.variante}>{cible.libelle}</Badge>
        </div>
        <h3 id={titre} className="text-[15px] font-semibold leading-snug">
          {event.titre}
        </h3>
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

      <div className="col-span-2 md:col-span-1">
        {event.statut === 'en_cours' ? (
          <JaugePresents eventId={event.id} />
        ) : (
          <JaugeInscrits event={event} />
        )}
      </div>

      <div className="col-span-2 md:col-span-1">
        <EventActions event={event} />
      </div>
    </li>
  );
}

function JaugeInscrits({ event }: { event: EventStaff }) {
  const inscrits = nombreInscrits(event);
  // Sans limite de places, la liste de l'API ne dit pas combien sont inscrits.
  if (inscrits === null || !event.capacite_max) return null;
  return (
    <JaugeEvenement
      libelle="Inscrits"
      valeur={inscrits}
      total={event.capacite_max}
      precision={inscrits >= event.capacite_max ? 'plein' : undefined}
    />
  );
}

/** Le jour même seulement : une lecture de plus par événement en cours. */
function JaugePresents({ eventId }: { eventId: number }) {
  const { data } = useEventStats(eventId);
  if (!data) return null;
  return (
    <JaugeEvenement
      libelle="Présents"
      ton="presents"
      valeur={data.presents}
      total={data.inscrits + data.presents + data.absents}
    />
  );
}
