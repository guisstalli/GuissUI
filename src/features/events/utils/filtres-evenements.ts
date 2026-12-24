import type { EventStaff } from '../types/schemas';

export const FILTRES = [
  { valeur: 'a_venir', libelle: 'À venir' },
  { valeur: 'en_cours', libelle: 'En cours' },
  { valeur: 'passes', libelle: 'Passés' },
  { valeur: 'brouillons', libelle: 'Brouillons' },
  { valeur: 'annules', libelle: 'Annulés' },
] as const;

export type Filtre = (typeof FILTRES)[number]['valeur'];

/** Anciennes adresses (`?statut=planifie`), encore présentes dans des favoris. */
const ANCIENS: Record<string, Filtre> = {
  planifie: 'a_venir',
  termine: 'passes',
  annule: 'annules',
};

export function lireFiltre(valeur: string | null | undefined): Filtre {
  const connu = FILTRES.find((f) => f.valeur === valeur);
  return connu?.valeur ?? ANCIENS[valeur ?? ''] ?? 'a_venir';
}

/** Date du jour « AAAA-MM-JJ », à l'heure du poste. */
export function aujourdhui(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Chaque événement appartient à une seule liste. */
export function filtreDe(event: EventStaff, jour = aujourdhui()): Filtre {
  if (event.statut === 'annule') return 'annules';
  if (event.statut === 'termine') return 'passes';
  if (event.statut === 'en_cours') return 'en_cours';
  if (event.publication === 'brouillon') return 'brouillons';
  return (event.date_fin ?? event.date_event) < jour ? 'passes' : 'a_venir';
}

const simplifier = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function correspond(event: EventStaff, recherche: string): boolean {
  const mots = simplifier(recherche).split(/\s+/).filter(Boolean);
  const texte = simplifier(
    [event.titre, event.lieu, event.ville, event.site_nom].join(' '),
  );
  return mots.every((mot) => texte.includes(mot));
}

/** Range les événements par liste : le plus proche d'abord, sauf les passés. */
export function repartir(
  events: EventStaff[],
  recherche: string,
  jour = aujourdhui(),
): Record<Filtre, EventStaff[]> {
  const trouves = events.filter((e) => correspond(e, recherche));
  const liste = (filtre: Filtre) => {
    const sens = filtre === 'passes' || filtre === 'annules' ? -1 : 1;
    return trouves
      .filter((e) => filtreDe(e, jour) === filtre)
      .sort((a, b) => sens * a.date_event.localeCompare(b.date_event));
  };
  return {
    a_venir: liste('a_venir'),
    en_cours: liste('en_cours'),
    passes: liste('passes'),
    brouillons: liste('brouillons'),
    annules: liste('annules'),
  };
}
