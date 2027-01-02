import { dateLongue } from '@/utils/dates-fr';

import type { EventStaff } from '../types/schemas';

import { aujourdhui } from './filtres-evenements';
import { formatPeriodeEvenement } from './format-periode';

const ETATS = {
  planifie: { libelle: 'Planifié', variante: 'info' },
  en_cours: { libelle: 'En cours', variante: 'succes' },
  termine: { libelle: 'Terminé', variante: 'neutre' },
  annule: { libelle: 'Annulé', variante: 'danger' },
} as const;

/** Un brouillon n'est pas sur le site : il se distingue d'un planifié. */
export const etatDe = ({
  statut,
  publication,
}: Pick<EventStaff, 'statut' | 'publication'>) =>
  statut === 'planifie' && publication === 'brouillon'
    ? ({ libelle: 'Brouillon', variante: 'alerte' } as const)
    : ETATS[statut];

const PUBLICS = {
  adulte: { libelle: 'Adultes', variante: 'adulte' },
  enfant: { libelle: 'Enfants', variante: 'enfant' },
  les_deux: { libelle: 'Adultes et enfants', variante: 'neutre' },
} as const;

/** Un événement conducteurs est un événement d'adultes : l'API l'impose. */
export const publicDe = ({
  pour_conducteurs,
  type_examen,
}: Pick<EventStaff, 'pour_conducteurs' | 'type_examen'>) =>
  pour_conducteurs
    ? ({ libelle: 'Conducteurs', variante: 'conducteur' } as const)
    : PUBLICS[type_examen];

const heures = (event: EventStaff) =>
  `${event.heure_debut.slice(0, 5)} – ${event.heure_fin.slice(0, 5)}`;

/** « Aujourd'hui, lundi 26 octobre · 08:00 – 17:00 », ou la période. */
export const quandDe = (event: EventStaff, jour = aujourdhui()): string =>
  event.date_event === jour && !event.date_fin
    ? `Aujourd'hui, ${dateLongue(jour)} · ${heures(event)}`
    : formatPeriodeEvenement(
        event.date_event,
        event.heure_debut,
        event.heure_fin,
        event.date_fin,
      );

/** Personnes inscrites, `null` si l'événement est sans limite de places. */
export const nombreInscrits = ({
  capacite_max,
  places_restantes,
}: Pick<EventStaff, 'capacite_max' | 'places_restantes'>): number | null =>
  capacite_max === null || places_restantes === null
    ? null
    : Math.max(0, capacite_max - places_restantes);
