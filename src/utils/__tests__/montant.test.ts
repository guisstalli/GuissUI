import { describe, expect, test } from 'vitest';

import { ecrireMontant, lireMontant, montantASaisir } from '../montant';

describe('montant', () => {
  test('s’écrit en francs CFA, avec des milliers séparés', () => {
    expect(ecrireMontant('25000.00').replace(/\s/g, ' ')).toBe('25 000 F CFA');
    expect(ecrireMontant(0)).toBe('0 F CFA');
  });

  test.each([
    ['25000', 25000],
    ['25 000', 25000],
    ['25.000', 25000],
    ['1.250.000', 1250000],
    ['1.250,50', 1250.5],
    ['12500,5', 12500.5],
  ])('« %s » se lit %d', (saisie, montant) => {
    expect(lireMontant(saisie)).toBe(montant);
  });

  test.each(['', 'abc', '-5', '12,345', '1e5'])(
    '« %s » n’est pas un montant',
    (saisie) => expect(lireMontant(saisie)).toBeNaN(),
  );

  test.each(['5000.00', '12500.50', '5000.5', '5000.000', '0.500', '25.00'])(
    '« %s » : un point qui ne sépare pas des milliers est refusé, pas retiré',
    (saisie) => expect(lireMontant(saisie)).toBeNaN(),
  );

  test('un montant de l’API se relit à l’identique', () => {
    expect(lireMontant(montantASaisir('12500.50'))).toBe(12500.5);
    expect(montantASaisir('12500.00')).toBe('12500');
  });
});
