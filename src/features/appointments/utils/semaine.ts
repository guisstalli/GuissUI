import { jourCourt, plusJours } from '@/utils/dates-fr';

import type { JourFerme, RdvConfig, RendezVous } from '../types/schemas';

/** Du lundi au dimanche, comme la semaine affichée. */
export const JOURS_OUVRABLES = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const satisfies readonly (keyof RdvConfig)[];

/** Ouverture affichée tant que les réglages ne sont pas connus. */
const HEURES_PAR_DEFAUT = { debut: 9, fin: 19 };

const heureDe = (heure: string) => Number(heure.slice(0, 2));

/** Première heure qui n'est plus ouverte : 18:30 donne 19, 18:00 donne 18. */
const heureFinExclue = (heure: string) =>
  heureDe(heure) + (heure.slice(3, 5) === '00' ? 0 : 1);

interface Semaine {
  lundi: string;
  rendezVous: readonly RendezVous[];
  config?: RdvConfig;
  joursFermes?: readonly JourFerme[];
}

/**
 * Grille de la semaine : du lundi au samedi, aux heures d'ouverture. Un
 * rendez-vous hors de ce cadre l'agrandit, pour ne jamais être caché.
 */
export function grilleSemaine({
  lundi,
  rendezVous,
  config,
  joursFermes = [],
}: Semaine) {
  const visibles = rendezVous.filter(({ statut }) => statut !== 'annule');

  const jours = JOURS_OUVRABLES.map((nom, rang) => {
    const date = plusJours(lundi, rang);
    const { nom: court, numero } = jourCourt(date);
    return {
      date,
      libelle: `${court} ${numero}`,
      ferme:
        (config ? !config[nom] : false) ||
        joursFermes.some((ferme) => ferme.date === date),
    };
  }).filter(
    ({ date, ferme }, rang) =>
      rang < 6 ||
      (config !== undefined && !ferme) ||
      visibles.some((r) => r.date === date),
  );

  const heuresPrises = visibles.map((r) => heureDe(r.heure_debut));
  const debut = Math.min(
    config ? heureDe(config.heure_debut) : HEURES_PAR_DEFAUT.debut,
    ...heuresPrises,
  );
  const fin = Math.max(
    config ? heureFinExclue(config.heure_fin) : HEURES_PAR_DEFAUT.fin,
    ...heuresPrises.map((heure) => heure + 1),
  );

  const heures = Array.from(
    { length: Math.max(0, fin - debut) },
    (_, rang) => debut + rang,
  ).map((heure) => ({
    libelle: `${String(heure).padStart(2, '0')}:00`,
    cases: jours.map(({ date }) =>
      visibles
        .filter((r) => r.date === date && heureDe(r.heure_debut) === heure)
        .sort((a, b) => a.heure_debut.localeCompare(b.heure_debut)),
    ),
  }));

  return { jours, heures };
}
