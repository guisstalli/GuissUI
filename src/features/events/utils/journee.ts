import type { AfficheProps } from '@/components/ui/affiche/affiche';
import { heureCourte } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';
import type { EntreeAgenda } from '@/utils/agenda';
import { aujourdhui, dateLongue, enMajuscule } from '@/utils/dates-fr';

import type { EventPublic } from '../types/schemas';

import { estSurPlusieursJours } from './format-periode';

export type EtatJournee = 'ouverte' | 'complete' | 'passee' | 'annulee';
export type PublicVise = 'conducteurs' | 'enfants' | 'adultes';

export function etatJournee(journee: EventPublic): EtatJournee {
  if (journee.statut === 'annule') return 'annulee';
  const dernierJour = journee.date_fin || journee.date_event;
  if (journee.statut === 'termine' || dernierJour < aujourdhui())
    return 'passee';
  return journee.places_restantes === 0 ? 'complete' : 'ouverte';
}

/** Une journée des conducteurs n'est pas une journée d'adultes ordinaire. */
export function estPour(journee: EventPublic, vise: PublicVise): boolean {
  if (vise === 'conducteurs' || journee.pour_conducteurs)
    return vise === 'conducteurs' && journee.pour_conducteurs;
  if (journee.type_examen === 'les_deux') return true;
  return journee.type_examen === (vise === 'enfants' ? 'enfant' : 'adulte');
}

const PUBLICS = {
  adulte: 'Adultes',
  enfant: 'Enfants',
  les_deux: 'Adultes et enfants',
} as const;

export const pourQui = (journee: EventPublic): string =>
  journee.pour_conducteurs ? 'Conducteurs' : PUBLICS[journee.type_examen];

/** « Samedi 16 janvier 2027, de 8 h à 14 h ». */
export function quand(journee: EventPublic): string {
  const { date_event: debut, date_fin: fin } = journee;
  const de = heureCourte(journee.heure_debut);
  const a = heureCourte(journee.heure_fin);
  if (fin && estSurPlusieursJours(debut, fin)) {
    return `Du ${dateLongue(debut)}, ${de}, au ${dateLongue(fin, { annee: true })}, ${a}`;
  }
  return `${enMajuscule(dateLongue(debut, { annee: true }))}, de ${de} à ${a}`;
}

/** « le samedi 16 janvier », ou « du samedi 16 janvier au lundi 18 janvier ». */
export function datesDe({
  date_event: debut,
  date_fin: fin,
}: EventPublic): string {
  return fin && estSurPlusieursJours(debut, fin)
    ? `du ${dateLongue(debut)} au ${dateLongue(fin)}`
    : `le ${dateLongue(debut)}`;
}

/** Pourquoi on ne peut plus s'inscrire. */
export const FERMETURE = {
  complete: 'Cette journée est complète.',
  passee: 'Cette journée a déjà eu lieu.',
  annulee: 'Cette journée est annulée.',
} as const;

/** Le lieu, suivi de la ville si le lieu ne la dit pas déjà. */
export function lieuComplet({ lieu, ville }: EventPublic): string {
  if (!ville || lieu.toLowerCase().includes(ville.toLowerCase())) return lieu;
  return `${lieu}, ${ville}`;
}

const placesEnClair = (nombre: number) =>
  `${nombre} place${nombre > 1 ? 's' : ''}`;

/** « 42 places » et « sur 150 », ou `null` quand la journée n'a pas de limite. */
export function places(
  journee: EventPublic,
): { libres: string; total: string; pourcent: number | null } | null {
  const { places_restantes: restantes, capacite_max: total } = journee;
  if (restantes === null) return null;
  return {
    libres: placesEnClair(restantes),
    total: total ? `sur ${total}` : '',
    pourcent: total
      ? Math.min(100, Math.max(0, Math.round((1 - restantes / total) * 100)))
      : null,
  };
}

const ETIQUETTES: Record<EtatJournee, string> = {
  ouverte: '',
  complete: 'Complet',
  passee: 'Passée',
  annulee: 'Annulée',
};

/** Ce que l'affiche d'une journée doit montrer. */
export function afficheDe(journee: EventPublic): AfficheProps {
  const etat = etatJournee(journee);
  return {
    titre: journee.titre,
    date: journee.date_event,
    heureDebut: journee.heure_debut,
    heureFin: journee.heure_fin,
    image: journee.affiche,
    cadrage: { x: journee.cadrage_x, y: journee.cadrage_y },
    etiquette: ETIQUETTES[etat] || (journee.gratuit ? 'Gratuit' : undefined),
    etat: etat === 'passee' || etat === 'annulee' ? etat : 'normal',
  };
}

/** Où s'inscrire : le formulaire, ou l'adresse choisie par l'organisateur. */
export function lienInscription(journee: EventPublic): {
  href: string;
  externe: boolean;
} {
  const externe = journee.lien_inscription_externe;
  return /^https:\/\//i.test(externe ?? '')
    ? { href: externe, externe: true }
    : {
        href: paths.events.publicRegister.getHref(journee.slug),
        externe: false,
      };
}

export const entreeAgenda = (
  journee: EventPublic,
  numero?: string,
): EntreeAgenda => ({
  identifiant: numero || journee.numero_evenement,
  titre: journee.titre,
  date: journee.date_event,
  dateFin: journee.date_fin,
  heureDebut: journee.heure_debut,
  heureFin: journee.heure_fin,
  lieu: lieuComplet(journee),
  description: numero ? `Numéro à montrer à l'accueil : ${numero}` : undefined,
});
