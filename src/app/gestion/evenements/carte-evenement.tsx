import { Calendar, MapPin, Users } from 'lucide-react';
import Link from 'next/link';

import { EventActions } from '@/app/gestion/evenements/event-actions-menu';
import { Affiche } from '@/components/ui/affiche/affiche';
import { Badge } from '@/components/ui/badge/badge';
import { paths } from '@/config/paths';
import type { EventStaff } from '@/features/events/types/schemas';
import { filtreDe } from '@/features/events/utils/filtres-evenements';
import { formatPeriodeEvenement } from '@/features/events/utils/format-periode';

const PUBLICS: Record<EventStaff['type_examen'], string> = {
  adulte: 'Adultes',
  enfant: 'Enfants',
  les_deux: 'Adultes et enfants',
};

function etatDe(event: EventStaff): { libelle: string; classe: string } {
  const complet = event.capacite_max !== null && event.places_restantes === 0;
  if (event.statut === 'annule')
    return { libelle: 'Annulé', classe: 'bg-red-100 text-red-800' };
  if (event.statut === 'termine')
    return { libelle: 'Terminé', classe: 'bg-slate-100 text-slate-700' };
  if (event.statut === 'en_cours')
    return { libelle: 'En cours', classe: 'bg-emerald-100 text-emerald-800' };
  if (event.publication === 'brouillon')
    return { libelle: 'Brouillon', classe: 'bg-amber-100 text-amber-900' };
  if (filtreDe(event) === 'passes')
    return { libelle: 'Date passée', classe: 'bg-slate-100 text-slate-700' };
  if (complet) return { libelle: 'Complet', classe: 'bg-sky-100 text-sky-800' };
  return { libelle: 'Publié', classe: 'bg-emerald-100 text-emerald-800' };
}

function Remplissage({ event }: { event: EventStaff }) {
  const { capacite_max: places, places_restantes: restantes } = event;
  if (event.statut === 'planifie' && event.publication === 'brouillon')
    return (
      <p className="text-sm text-muted-foreground">
        Pas encore visible sur le site
      </p>
    );
  // Sans limite de places, la liste ne connaît pas le nombre d'inscrits.
  if (!places || restantes === null)
    return (
      <p className="text-sm text-muted-foreground">Sans limite de places</p>
    );
  const inscrits = Math.max(0, places - restantes);
  return (
    <div className="grid gap-1.5">
      <p className="text-sm">
        <strong>
          {inscrits} {inscrits > 1 ? 'inscrits' : 'inscrit'}
        </strong>{' '}
        sur {places}
      </p>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.min(100, (inscrits / places) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function CarteEvenement({ event }: { event: EventStaff }) {
  const etat = etatDe(event);
  const etatAffiche = { annule: 'annulee', termine: 'passee' } as const;

  return (
    <li className="flex gap-4 rounded-xl border border-border bg-card p-4 sm:gap-5">
      <div className="w-[92px] shrink-0 sm:w-[132px]" aria-hidden="true">
        <Affiche
          titre={event.titre}
          date={event.date_event}
          heureDebut={event.heure_debut}
          heureFin={event.heure_fin}
          image={event.affiche}
          cadrage={{ x: event.cadrage_x, y: event.cadrage_y }}
          etat={etatAffiche[event.statut as keyof typeof etatAffiche]}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          <Badge className={etat.classe}>{etat.libelle}</Badge>
          {event.pour_conducteurs && (
            <Badge className="bg-sky-50 text-sky-800">Conducteurs</Badge>
          )}
        </div>
        <h2 className="text-base font-semibold leading-snug">
          <Link
            href={paths.events.staff.inscriptions.getHref(event.id)}
            className="hover:text-primary hover:underline"
          >
            {event.titre}
          </Link>
        </h2>
        <ul className="grid gap-1 text-sm text-muted-foreground">
          {[
            {
              icone: Calendar,
              texte: formatPeriodeEvenement(
                event.date_event,
                event.heure_debut,
                event.heure_fin,
                event.date_fin,
              ),
            },
            {
              icone: MapPin,
              texte: [event.lieu, event.ville].filter(Boolean).join(', '),
            },
            { icone: Users, texte: PUBLICS[event.type_examen] },
          ].map(({ icone: Icone, texte }) => (
            <li key={texte} className="flex items-start gap-1.5">
              <Icone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {texte}
            </li>
          ))}
        </ul>
        <Remplissage event={event} />
        <div className="mt-auto pt-1">
          <EventActions event={event} />
        </div>
      </div>
    </li>
  );
}
