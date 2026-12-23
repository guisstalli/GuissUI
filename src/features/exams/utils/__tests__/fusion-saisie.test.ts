import { libelleChamp, libelleValeur } from '../blocs-examen';
import { champsModifies, fusionnerBloc, memeValeur } from '../fusion-saisie';

describe('memeValeur', () => {
  it.each([
    [null, undefined],
    ['', null],
    [[], null],
    [Number.NaN, null],
    [0.5, '0.500'],
    [
      ['A', 'B'],
      ['A', 'B'],
    ],
    [{ a: 1, b: null }, { a: 1 }],
  ])('%j vaut %j', (a, b) => {
    expect(memeValeur(a, b)).toBe(true);
    expect(memeValeur(b, a)).toBe(true);
  });

  it.each([
    [false, null],
    [0, null],
    [0, ''],
    [['A'], ['A', 'B']],
    [1, 'un'],
    [0, ' '],
  ])('%j ne vaut pas %j', (a, b) => {
    expect(memeValeur(a, b)).toBe(false);
    expect(memeValeur(b, a)).toBe(false);
  });
});

describe('fusionnerBloc', () => {
  it('met à jour les champs non modifiés, garde les autres', () => {
    expect(
      fusionnerBloc({ od: 14, og: 15 }, { od: 18, og: 15 }, { od: 14, og: 20 }),
    ).toEqual({ aMettreAJour: { og: 20 }, enConflit: [] });
  });

  it('signale un conflit seulement si les deux côtés divergent', () => {
    expect(fusionnerBloc({ od: 14 }, { od: 18 }, { od: 22 }).enConflit).toEqual(
      ['od'],
    );
    expect(fusionnerBloc({ od: 14 }, { od: 18 }, { od: 18 }).enConflit).toEqual(
      [],
    );
  });

  it('efface un champ vidé ailleurs', () => {
    expect(fusionnerBloc({ od: 14 }, { od: 14 }, {}).aMettreAJour).toEqual({
      od: null,
    });
  });

  it("ignore les champs que l'API ne connaît pas", () => {
    expect(champsModifies({}, { ptosis_modifie: true, image: 'x' })).toEqual(
      [],
    );
  });
});

describe('libellés de la fenêtre de choix', () => {
  it('rend les champs et les valeurs lisibles', () => {
    expect(libelleChamp('avsc_od')).toBe('Acuité sans correction œil droit');
    expect(libelleValeur(null)).toBe('vide');
    expect(libelleValeur([])).toBe('vide');
    expect(libelleValeur(false)).toBe('Non');
    expect(libelleValeur(0.5)).toBe('0,5');
    expect(libelleValeur(['BAV', 'PRESENCE_LESION'])).toBe(
      'BAV, presence lesion',
    );
    expect(libelleValeur([{ titre: 'OCT', valeur: 3, note: null }])).toBe(
      'OCT 3',
    );
  });
});
