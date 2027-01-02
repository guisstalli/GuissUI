import type { AnalyticsFilters } from '../types/types';

/**
 * Sérialise les filtres analytiques en query params.
 * Une valeur tableau (site_id) est ajoutée en paramètres répétables
 * (`site_id=1&site_id=2`) — JAMAIS jointe en une chaîne `1,2`, sinon l'API la
 * lit comme un seul entier et refuse la requête.
 */
export const analyticsFiltersToSearchParams = (
  filters: AnalyticsFilters,
): URLSearchParams => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([cle, valeur]) => {
    if (valeur === undefined || valeur === null || valeur === '') return;
    if (Array.isArray(valeur)) {
      valeur.forEach((element) => params.append(cle, String(element)));
    } else {
      params.set(cle, String(valeur));
    }
  });
  return params;
};

/** Forme unique des filtres : deux écritures du même choix partagent le cache. */
export const normalizeAnalyticsFilters = (
  filters: AnalyticsFilters,
): AnalyticsFilters => ({
  date_start: filters.date_start || undefined,
  date_end: filters.date_end || undefined,
  analytics_scope: filters.analytics_scope ?? 'population',
  exam_type: filters.exam_type ?? 'all',
  site_id: filters.site_id?.length ? filters.site_id : undefined,
  sex: filters.sex,
  age_band: filters.age_band ?? 'all',
  exam_scope: filters.exam_scope ?? 'all',
  driver_scope: filters.driver_scope,
});
