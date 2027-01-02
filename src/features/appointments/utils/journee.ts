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
