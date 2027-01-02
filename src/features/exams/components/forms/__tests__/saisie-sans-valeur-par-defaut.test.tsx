import { describe, expect, test } from 'vitest';

import { STEREOSCOPY_LANG_VALUES } from '../../../types/schemas';
import { avisAcuite } from '../../../utils/avis-acuite';

// Lot 4 du plan : saisie sans valeur par défaut — examens (C26, C27b).

describe('C26 — avis non bloquants de l’acuité', () => {
  test('lunettes moins bonnes que sans : à partir de 2 dixièmes, inclus', () => {
    expect(avisAcuite({ avsc_od: 8, avac_od: 7 }, 'avac', 'od')).toBeNull();
    expect(avisAcuite({ avsc_od: 8, avac_od: 6 }, 'avac', 'od')).toBe(
      '2 dixièmes de moins que sans lunettes : vérifiez que les lignes ne sont pas inversées.',
    );
  });

  test('0,5 signalé comme hors échelle, et exclu de la comparaison', () => {
    expect(avisAcuite({ avsc_og: 0.5 }, 'avsc', 'og')).toMatch(
      /0,5 n'est pas une valeur de l'échelle/,
    );
    expect(avisAcuite({ avsc_og: 0.5, avac_og: 0 }, 'avac', 'og')).toBeNull();
  });

  test('aucun avis pour une saisie cohérente ou incomplète', () => {
    expect(avisAcuite({ avsc_od: 6, avac_od: 9 }, 'avac', 'od')).toBeNull();
    expect(avisAcuite({ avac_od: 2 }, 'avac', 'od')).toBeNull();
  });
});

describe('C27b — Lang II saisi en résultat', () => {
  test('réussi, échoué ou non fait', () => {
    expect([...STEREOSCOPY_LANG_VALUES]).toEqual([
      'reussi',
      'echoue',
      'non_fait',
    ]);
  });
});
