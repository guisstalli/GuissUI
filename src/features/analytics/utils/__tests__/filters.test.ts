import { describe, expect, test } from 'vitest';

import { DEFAULT_ANALYTICS_FILTERS } from '../../types/types';
import {
  analyticsFiltersToSearchParams,
  normalizeAnalyticsFilters,
} from '../filters';

describe('analyticsFiltersToSearchParams', () => {
  test('sérialise site_id en paramètres répétables (pas une chaîne 1,2)', () => {
    const params = analyticsFiltersToSearchParams({
      ...DEFAULT_ANALYTICS_FILTERS,
      site_id: [1, 2],
    });
    expect(params.getAll('site_id')).toEqual(['1', '2']);
  });

  test('omet les valeurs vides / undefined', () => {
    const params = analyticsFiltersToSearchParams({
      ...DEFAULT_ANALYTICS_FILTERS,
      sex: undefined,
      date_start: '',
    });
    expect(params.has('sex')).toBe(false);
    expect(params.has('date_start')).toBe(false);
  });

  test('C18 — le périmètre conducteur part dans la requête', () => {
    const params = analyticsFiltersToSearchParams(
      normalizeAnalyticsFilters({
        ...DEFAULT_ANALYTICS_FILTERS,
        driver_scope: 'all',
      }),
    );
    expect(params.get('driver_scope')).toBe('all');
  });
});
