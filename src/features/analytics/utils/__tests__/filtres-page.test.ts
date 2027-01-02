import { describe, expect, test } from 'vitest';

import {
  ecrireFiltres,
  libelleClasseAge,
  lireFiltres,
  regrouper,
} from '../filtres-page';

describe('filtres dans l’adresse', () => {
  test('une valeur inconnue vaut le défaut', () => {
    expect(
      lireFiltres(
        new URLSearchParams('periode=an&public=x&sexe=Z&age=vieux&site=abc'),
      ),
    ).toEqual({
      site: undefined,
      periode: '4-semaines',
      public: 'sauf-conducteurs',
      sexe: undefined,
      age: undefined,
    });
  });

  test('revenir au défaut enlève le filtre de l’adresse, garde l’onglet', () => {
    const adresse = new URLSearchParams('onglet=sites&site=4&public=enfants');
    expect(
      ecrireFiltres(adresse, {
        site: undefined,
        public: 'sauf-conducteurs',
      }).toString(),
    ).toBe('onglet=sites');
  });
});

test.each([
  ['0-1', 'Moins de 2 ans'],
  ['16-39', '16 à 39 ans'],
  ['60+', '60 ans et plus'],
])('classe %s : %s', (classe, libelle) => {
  expect(libelleClasseAge(classe)).toBe(libelle);
});

describe('regrouper', () => {
  const jour = (date: string, adultes: number, enfants: number) => ({
    date,
    adult_examens: adultes,
    child_examens: enfants,
    total_examens: adultes + enfants,
  });

  test('par mois, un mois sans examen reste à zéro', () => {
    const tranches = regrouper({
      sansConducteurs: {
        filters: {},
        timeline: [jour('2026-11-30', 4, 1), jour('2027-01-02', 2, 0)],
      },
      conducteurs: { filters: {}, timeline: [jour('2027-01-01', 3, 0)] },
      periode: '3-mois',
      fin: '2027-01-02',
    });
    expect(tranches).toEqual([
      { libelle: 'novembre 2026', adultes: 4, enfants: 1, conducteurs: 0 },
      { libelle: 'décembre 2026', adultes: 0, enfants: 0, conducteurs: 0 },
      { libelle: 'janvier 2027', adultes: 2, enfants: 0, conducteurs: 3 },
    ]);
  });
});
