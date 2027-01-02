import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  ageLe,
  ecrireTelephone,
  initiales,
  jourEnClair,
  masquerTelephone,
  texteAge,
  typePatient,
} from '../fiche-patient';

describe('typePatient', () => {
  test.each([
    [{ is_adult: true, has_driver: true }, 'conducteur'],
    [{ is_adult: true, has_driver: false }, 'adulte'],
    [{ is_adult: false }, 'enfant'],
  ])('%j → %s', (patient, type) => expect(typePatient(patient)).toBe(type));
});

describe('initiales', () => {
  test.each([
    ['Awa Essai', 'AE'],
    ['Awa Marie Essai', 'AE'],
    ['  awa ', 'A'],
    ['', ''],
  ])('« %s » → « %s »', (nom, attendu) => expect(initiales(nom)).toBe(attendu));
});

describe('téléphones', () => {
  test.each([
    ['+221771234567', '77 … 67'],
    ['771234567', '77 … 67'],
    [null, 'Non renseigné'],
    ['12', 'Non renseigné'],
  ])('masque %s', (numero, attendu) =>
    expect(masquerTelephone(numero)).toBe(attendu),
  );

  test('écrit un numéro sénégalais par groupes, les autres tels quels', () => {
    expect(ecrireTelephone('+221771234567')).toBe('77 123 45 67');
    expect(ecrireTelephone('+33612345678')).toBe('+33612345678');
    expect(ecrireTelephone(undefined)).toBe('');
  });
});

describe('âges', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-06-15T10:00:00') }));
  afterEach(() => vi.useRealTimers());

  test("compte les années révolues, à la veille et au jour de l'anniversaire", () => {
    expect(ageLe('2000-06-16')).toBe(25);
    expect(ageLe('2000-06-15')).toBe(26);
    expect(ageLe('2000-06-15', '2018-06-14')).toBe(17);
  });

  test('ne devine pas une date absente ou illisible', () => {
    expect(ageLe('')).toBeNull();
    expect(ageLe(null)).toBeNull();
    expect(ageLe('pas une date')).toBeNull();
  });

  test("écrit l'âge, et dit quand la date est estimée", () => {
    const patient = { age: 40, sex: 'H', date_de_naissance: '1986-01-01' };
    expect(texteAge(patient)).toBe('40 ans');
    expect(texteAge({ ...patient, date_naissance_approximative: true })).toBe(
      'Environ 40 ans (né vers 1986)',
    );
    expect(
      texteAge({ ...patient, sex: 'A', date_naissance_approximative: true }),
    ).toBe('Environ 40 ans (né(e) vers 1986)');
  });

  test('écrit une date au format du pays', () => {
    expect(jourEnClair('2026-02-03')).toBe('03/02/2026');
    expect(jourEnClair(null)).toBe('');
  });
});
