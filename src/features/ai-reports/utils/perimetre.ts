import { aujourdhui, plusJours } from '@/utils/dates-fr';

import type { SourceDisplay } from '../types';

// Périmètre choisi au-dessus du carnet de l'assistant.

export const PERIODES = [
  { valeur: 'toutes', libelle: 'Toutes les périodes' },
  { valeur: 'jour', libelle: "Aujourd'hui" },
  { valeur: 'semaine', libelle: '7 derniers jours' },
] as const;

export const PUBLICS = [
  { valeur: 'tous', libelle: 'Tous publics' },
  { valeur: 'adultes', libelle: 'Adultes' },
  { valeur: 'enfants', libelle: 'Enfants' },
  { valeur: 'conducteurs', libelle: 'Conducteurs' },
] as const;

export type PerimetreCarnet = {
  site: number | null;
  periode: (typeof PERIODES)[number]['valeur'];
  public: (typeof PUBLICS)[number]['valeur'];
};

export const PERIMETRE_ENTIER: PerimetreCarnet = {
  site: null,
  periode: 'toutes',
  public: 'tous',
};

/** Comme sur les autres écrans, « Adultes » laisse les conducteurs à part. */
const FILTRES_DU_PUBLIC: Record<
  PerimetreCarnet['public'],
  Record<string, string>
> = {
  tous: {},
  adultes: { exam_type: 'adult', driver_scope: 'exclude' },
  enfants: { exam_type: 'child' },
  conducteurs: { driver_scope: 'only' },
};

/** Les filtres envoyés au serveur ; ce qui n'est pas restreint ne part pas. */
export function filtresDuPerimetre({
  site,
  periode,
  public: publicVise,
}: PerimetreCarnet): Record<string, unknown> {
  const jour = aujourdhui();
  return {
    ...(site !== null ? { site_id: [site] } : {}),
    ...(periode !== 'toutes'
      ? {
          date_start: periode === 'jour' ? jour : plusJours(jour, -6),
          date_end: jour,
        }
      : {}),
    ...FILTRES_DU_PUBLIC[publicVise],
  };
}

/**
 * Le périmètre réellement lu, d'après les sources de la réponse : l'assistant
 * peut avoir restreint davantage que la barre du carnet.
 */
export function perimetreDesSources(sources: SourceDisplay[]): string {
  // Une étape sans effectif (retrouver un site, une période) ne compte rien.
  const lus = new Set(
    sources
      .filter(({ cell_count }) => cell_count !== null)
      .map(({ filters }) =>
        filters.map(({ label, value }) => `${label} : ${value}`).join(' · '),
      ),
  );
  if (lus.size === 0) return '';
  if (lus.size > 1) {
    return 'Les étapes du calcul n’ont pas toutes le même périmètre : voir « Comment j’ai compté ».';
  }
  return [...lus][0] || 'Toutes les données, sans filtre';
}
