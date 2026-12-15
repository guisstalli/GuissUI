import { describe, expect, test } from 'vitest';

import { allNavUrls, resolveActiveUrl } from '../sidebar';

describe('navigation à plat', () => {
  test('Patients et Examens sont des entrées de premier niveau', () => {
    const urls = allNavUrls();

    expect(urls).toContain('/patients');
    expect(urls).toContain('/exams');
  });

  test('la corbeille des patients allume l’entrée Patients', () => {
    const actif = resolveActiveUrl('/patients/corbeille', allNavUrls());

    expect(actif).toBe('/patients');
  });
});
