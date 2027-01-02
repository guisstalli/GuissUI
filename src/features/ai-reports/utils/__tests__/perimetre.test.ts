import { describe, expect, test } from 'vitest';

import {
  filtresDuPerimetre,
  PERIMETRE_ENTIER,
  perimetreDesSources,
} from '../perimetre';

describe('Périmètre du carnet', () => {
  test('rien de restreint, rien d’envoyé', () => {
    expect(filtresDuPerimetre(PERIMETRE_ENTIER)).toEqual({});
  });

  test.each([
    ['adultes', { exam_type: 'adult', driver_scope: 'exclude' }],
    ['enfants', { exam_type: 'child' }],
    ['conducteurs', { driver_scope: 'only' }],
  ] as const)('public %s', (publicVise, attendu) => {
    expect(
      filtresDuPerimetre({ ...PERIMETRE_ENTIER, public: publicVise }),
    ).toEqual(attendu);
  });

  test('une lecture sans filtre est dite telle quelle', () => {
    const source = { tool: 't', label: 'l', filters: [], cell_count: 3 };
    expect(perimetreDesSources([source])).toBe(
      'Toutes les données, sans filtre',
    );
    expect(perimetreDesSources([{ ...source, cell_count: null }])).toBe('');
  });
});
