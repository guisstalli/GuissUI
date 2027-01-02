import type { EventStaff } from '../types/schemas';

export const FILTRES = [
  { valeur: 'tous', libelle: 'Tous' },
  { valeur: 'planifies', libelle: 'Planifiés' },
  { valeur: 'en_cours', libelle: 'En cours' },
  { valeur: 'passes', libelle: 'Passés' },
] as const;

export type Filtre = (typeof FILTRES)[number]['valeur'];

/** Anciennes adresses, encore présentes dans des favoris. */
const ANCIENS: Record<string, Filtre> = {
  planifie: 'planifies',
  a_venir: 'planifies',
  brouillons: 'planifies',
  termine: 'passes',
  annule: 'passes',
  annules: 'passes',
};

export function lireFiltre(valeur: string | null | undefined): Filtre {
  const connu = FILTRES.find((f) => f.valeur === valeur);
  return connu?.valeur ?? ANCIENS[valeur ?? ''] ?? 'tous';
}

/** Date du jour « AAAA-MM-JJ », à l'heure du poste. */
export function aujourdhui(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Un brouillon est planifié ; un événement annulé est passé. */
function filtreDe({ statut }: EventStaff): Exclude<Filtre, 'tous'> {
  if (statut === 'en_cours') return 'en_cours';
  return statut === 'planifie' ? 'planifies' : 'passes';
}

/**
 * Range les événements par liste : en cours, puis le prochain planifié
 * d'abord, puis le dernier passé d'abord.
 */
export function repartir(events: EventStaff[]): Record<Filtre, EventStaff[]> {
  const liste = (filtre: Filtre) => {
    const sens = filtre === 'passes' ? -1 : 1;
    return events
      .filter((e) => filtreDe(e) === filtre)
      .sort((a, b) => sens * a.date_event.localeCompare(b.date_event));
  };
  const listes = {
    planifies: liste('planifies'),
    en_cours: liste('en_cours'),
    passes: liste('passes'),
  };
  return {
    tous: [...listes.en_cours, ...listes.planifies, ...listes.passes],
    ...listes,
  };
}

/** « 1 en cours aujourd'hui · 3 planifiés ». */
export function resumer(listes: Record<Filtre, EventStaff[]>): string {
  const planifies = listes.planifies.length;
  return `${listes.en_cours.length} en cours aujourd'hui · ${planifies} ${
    planifies > 1 ? 'planifiés' : 'planifié'
  }`;
}
