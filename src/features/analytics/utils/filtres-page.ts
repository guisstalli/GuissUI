import { libelleSemaine, moisEtAnnee, plusJours } from '@/utils/dates-fr';

import type { AnalyticsFilters, AnalyticsTimeline } from '../types/types';

export const PERIODES = [
  { valeur: '4-semaines', libelle: '4 dernières semaines' },
  { valeur: '3-mois', libelle: '3 derniers mois' },
] as const;
type Periode = (typeof PERIODES)[number]['valeur'];

/** « Tous sauf conducteurs » est le défaut, comme dans l'API. */
export const PUBLICS = [
  {
    valeur: 'sauf-conducteurs',
    libelle: 'Tous sauf conducteurs',
    adultes: true,
    enfants: true,
    conducteurs: false,
    api: { exam_type: 'all', driver_scope: 'exclude' },
  },
  {
    valeur: 'tous',
    libelle: 'Tous',
    adultes: true,
    enfants: true,
    conducteurs: true,
    api: { exam_type: 'all', driver_scope: 'all' },
  },
  {
    valeur: 'adultes',
    libelle: 'Adultes',
    adultes: true,
    enfants: false,
    conducteurs: false,
    api: { exam_type: 'adult', driver_scope: 'exclude' },
  },
  {
    valeur: 'enfants',
    libelle: 'Enfants',
    adultes: false,
    enfants: true,
    conducteurs: false,
    api: { exam_type: 'child', driver_scope: 'exclude' },
  },
  {
    valeur: 'conducteurs',
    libelle: 'Conducteurs',
    adultes: false,
    enfants: false,
    conducteurs: true,
    api: { exam_type: 'all', driver_scope: 'only' },
  },
] as const;
export type Public = (typeof PUBLICS)[number];

export const SEXES = [
  { valeur: 'F', libelle: 'Femmes' },
  { valeur: 'H', libelle: 'Hommes' },
] as const;

export type FiltresPage = {
  site?: number;
  periode: Periode;
  public: Public['valeur'];
  sexe?: 'F' | 'H';
  /** Classe d'âge du serveur : « 2-5 », « 60+ ». */
  age?: string;
};

export const publicDe = (filtres: FiltresPage): Public =>
  PUBLICS.find(({ valeur }) => valeur === filtres.public) ?? PUBLICS[0];

/** Filtres lus dans l'adresse ; une valeur inconnue vaut le défaut. */
export function lireFiltres(adresse: URLSearchParams): FiltresPage {
  const choix = <T extends string>(
    options: ReadonlyArray<{ valeur: T }>,
    cle: string,
  ) => options.find(({ valeur }) => valeur === adresse.get(cle))?.valeur;
  const age = adresse.get('age');
  return {
    site: Number(adresse.get('site')) || undefined,
    periode: choix(PERIODES, 'periode') ?? '4-semaines',
    public: choix(PUBLICS, 'public') ?? 'sauf-conducteurs',
    sexe: choix(SEXES, 'sexe'),
    age: age && /^\d+(-\d+|\+)$/.test(age) ? age : undefined,
  };
}

/** Adresse des filtres : ce qui vaut le défaut n'y est pas écrit. */
export function ecrireFiltres(
  adresse: URLSearchParams,
  changement: Partial<FiltresPage>,
): URLSearchParams {
  const suivante = new URLSearchParams(adresse);
  for (const [cle, valeur] of Object.entries(changement)) {
    if (!valeur || valeur === '4-semaines' || valeur === 'sauf-conducteurs') {
      suivante.delete(cle);
    } else {
      suivante.set(cle, String(valeur));
    }
  }
  return suivante;
}

export function bornes(
  periode: Periode,
  fin: string,
): { debut: string; fin: string } {
  if (periode === '4-semaines') return { debut: plusJours(fin, -27), fin };
  const [annee, mois] = fin.split('-').map(Number);
  const debut = new Date(Date.UTC(annee, mois - 3, 1));
  return { debut: debut.toISOString().slice(0, 10), fin };
}

export function versApi(filtres: FiltresPage, fin: string): AnalyticsFilters {
  const { debut } = bornes(filtres.periode, fin);
  return {
    analytics_scope: 'population',
    exam_scope: 'all',
    date_start: debut,
    date_end: fin,
    site_id: filtres.site ? [filtres.site] : undefined,
    sex: filtres.sexe,
    age_band: filtres.age ?? 'all',
    ...publicDe(filtres).api,
  };
}

/** « 2-5 » devient « 2 à 5 ans ». */
export function libelleClasseAge(classe: string): string {
  if (classe.endsWith('+')) return `${classe.slice(0, -1)} ans et plus`;
  const [debut, fin] = classe.split('-').map(Number);
  return debut === 0 ? `Moins de ${fin + 1} ans` : `${debut} à ${fin} ans`;
}

export type Tranche = {
  libelle: string;
  adultes: number;
  enfants: number;
  conducteurs: number;
};

/**
 * Examens par tranche de 7 jours ou par mois. Deux lectures : l'API ne sépare
 * pas les conducteurs dans une seule.
 */
export function regrouper({
  sansConducteurs,
  conducteurs,
  periode,
  fin,
}: {
  sansConducteurs?: AnalyticsTimeline;
  conducteurs?: AnalyticsTimeline;
  periode: Periode;
  fin: string;
}): Tranche[] {
  const { debut } = bornes(periode, fin);
  const parMois = periode === '3-mois';
  const tranches = new Map<string, Tranche>();
  const vide = (libelle: string): Tranche => ({
    libelle,
    adultes: 0,
    enfants: 0,
    conducteurs: 0,
  });

  // Les tranches sans examen existent aussi : un trou n'est pas une absence.
  if (parMois) {
    const [annee, mois] = debut.split('-').map(Number);
    for (let i = 0; i < 3; i += 1) {
      const cle = new Date(Date.UTC(annee, mois - 1 + i, 1))
        .toISOString()
        .slice(0, 7);
      tranches.set(cle, vide(moisEtAnnee(`${cle}-01`)));
    }
  } else {
    for (let i = 0; i < 4; i += 1) {
      const premier = plusJours(debut, i * 7);
      tranches.set(
        premier,
        vide(libelleSemaine(premier, plusJours(premier, 6))),
      );
    }
  }

  const cleDe = (date: string) =>
    parMois
      ? date.slice(0, 7)
      : [...tranches.keys()].filter((premier) => premier <= date).at(-1);
  const ajouter = (
    lignes: AnalyticsTimeline['timeline'],
    compter: (
      tranche: Tranche,
      ligne: AnalyticsTimeline['timeline'][0],
    ) => void,
  ) =>
    lignes.forEach((ligne) => {
      const tranche = tranches.get(cleDe(ligne.date) ?? '');
      if (tranche) compter(tranche, ligne);
    });

  ajouter(sansConducteurs?.timeline ?? [], (tranche, ligne) => {
    tranche.adultes += ligne.adult_examens;
    tranche.enfants += ligne.child_examens;
  });
  ajouter(conducteurs?.timeline ?? [], (tranche, ligne) => {
    tranche.conducteurs += ligne.total_examens;
  });
  return [...tranches.values()];
}
