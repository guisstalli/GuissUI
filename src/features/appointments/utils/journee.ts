import type { RendezVous } from '../types/schemas';

export const LIBELLES_STATUT = {
  en_attente: 'En attente',
  confirme: 'Confirmé',
  present: 'Présent',
  absent: 'Absent',
  annule: 'Annulé',
} as const satisfies Record<RendezVous['statut'], string>;

/** Heure locale « HH:MM:SS », comparable à `heure_debut`. */
const heureCourante = (maintenant: Date) =>
  [maintenant.getHours(), maintenant.getMinutes(), maintenant.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');

/**
 * Journée de rendez-vous, annulés exclus : un rendez-vous annulé n'est ni
 * attendu ni manqué.
 */
export function resumerJournee(
  rendezVous: readonly RendezVous[],
  maintenant = new Date(),
) {
  const heure = heureCourante(maintenant);
  const maintenus = rendezVous
    .filter(({ statut }) => statut !== 'annule')
    .sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));
  const passes = maintenus.filter((r) => r.heure_debut <= heure);
  return {
    maintenus,
    passes: passes.length,
    presents: passes.filter(({ statut }) => statut === 'present').length,
    enAttente: maintenus.filter(({ statut }) => statut === 'en_attente').length,
    aVenir: maintenus.filter(
      (r) =>
        r.heure_debut > heure &&
        (r.statut === 'confirme' || r.statut === 'en_attente'),
    ),
  };
}

/** Filtres de la journée, tels que les portent les tuiles et l'adresse. */
export const ETATS_JOURNEE = {
  tous: ['en_attente', 'confirme', 'present', 'absent', 'annule'],
  attente: ['en_attente'],
  confirme: ['confirme'],
  present: ['present'],
  autre: ['absent', 'annule'],
} as const satisfies Record<string, readonly RendezVous['statut'][]>;

export type EtatJournee = keyof typeof ETATS_JOURNEE;

export const estEtatJournee = (valeur: string | null): valeur is EtatJournee =>
  valeur !== null && valeur in ETATS_JOURNEE;

/** Encore attendu : ni venu, ni absent, ni annulé. */
export const estOuvert = ({ statut }: Pick<RendezVous, 'statut'>) =>
  statut === 'en_attente' || statut === 'confirme';

/** Chiffres d'un jour quelconque, à la date et à l'heure de `maintenant`. */
export function compterJournee(
  rendezVous: readonly RendezVous[],
  maintenant = new Date(),
) {
  const aujourdhui = [
    maintenant.getFullYear(),
    String(maintenant.getMonth() + 1).padStart(2, '0'),
    String(maintenant.getDate()).padStart(2, '0'),
  ].join('-');
  const instant = `${aujourdhui}T${heureCourante(maintenant)}`;
  const estPasse = (r: RendezVous) => `${r.date}T${r.heure_debut}` <= instant;
  const nombre = (statut: RendezVous['statut']) =>
    rendezVous.filter((r) => r.statut === statut).length;

  return {
    total: rendezVous.length,
    aVenir: rendezVous.filter((r) => estOuvert(r) && !estPasse(r)).length,
    attente: nombre('en_attente'),
    confirmes: nombre('confirme'),
    presents: nombre('present'),
    // Une personne venue en avance compte parmi les passés : sinon on lirait
    // « 2 sur 1 ».
    passes: rendezVous.filter(
      (r) => r.statut === 'present' || (r.statut !== 'annule' && estPasse(r)),
    ).length,
    autres: nombre('absent') + nombre('annule'),
  };
}

/** « 4 présents sur 5 passés », vide tant qu'aucun n'est passé. */
export const presencePassee = ({
  passes,
  presents,
}: {
  passes: number;
  presents: number;
}) =>
  passes > 0
    ? `${presents} présent${presents > 1 ? 's' : ''} sur ${passes} passé${passes > 1 ? 's' : ''}`
    : '';
