import { describe, expect, it } from 'vitest';

import type { OrdonnanceListItem } from '../../api/ordonnances';
import { lignesOrdonnance, prescripteur } from '../ordonnance-lecture';
import {
  MedicamentSchema,
  nombreOuVide,
  normalizeOeil,
} from '../ordonnance-schema';

const LIGNE = {
  nom_prescrit: 'Larmes artificielles',
  forme_galenique: 'COLLYRE',
  posologie: '1 goutte matin et soir',
};

describe('œil concerné', () => {
  it.each(['COLLYRE', 'POMMADE'])(
    'accepte « les deux yeux » pour la forme %s, comme l’API',
    (forme_galenique) => {
      expect(
        MedicamentSchema.safeParse({ ...LIGNE, forme_galenique, oeil: 'ODG' })
          .success,
      ).toBe(true);
    },
  );

  it.each([undefined, ''])('refuse un œil non choisi (%j)', (oeil) => {
    const resultat = MedicamentSchema.safeParse({ ...LIGNE, oeil });
    expect(resultat.error?.issues[0].message).toBe('Œil concerné requis');
  });

  it.each([
    ['OD', 'OD'],
    ['OG', 'OG'],
    ['ODG', 'ODG'],
    ['OU', 'ODG'],
    ['NA', 'NA'],
    [undefined, 'ODG'],
    [null, 'ODG'],
    ['INCONNU', 'ODG'],
  ])('relit %s comme %s, à la manière de l’API', (lu, attendu) => {
    expect(normalizeOeil(lu)).toBe(attendu);
  });
});

it('un nombre effacé n’est pas un zéro', () => {
  expect(nombreOuVide('')).toBeNull();
  expect(nombreOuVide('0')).toBe(0);
  expect(nombreOuVide('-1.25')).toBe(-1.25);
});

describe('lecture à l’écran', () => {
  const ordonnance = (donnees: object, type = 'MEDICAMENTEUSE') =>
    ({
      type_ordonnance: type,
      prescription_data: donnees,
      notes_generales: '',
      prochain_rdv: '',
      medecin: null,
    }) as unknown as OrdonnanceListItem;

  it('médicaments : nom, dosage, posologie, durée, œil et instructions', () => {
    expect(
      lignesOrdonnance(
        ordonnance({
          medicaments: [
            { ...LIGNE, dosage: '0,5 %', duree_jours: 30, oeil: 'OG' },
            { ...LIGNE, nom_prescrit: 'Vitamine A', oeil: 'NA' },
          ],
          prochain_rdv: 'Dans 3 mois',
        }),
      ),
    ).toEqual([
      'Larmes artificielles 0,5 % : 1 goutte matin et soir, 30 jours, Œil gauche',
      'Vitamine A : 1 goutte matin et soir',
      'Prochain RDV : Dans 3 mois',
    ]);
  });

  it('correction : un œil sans valeur n’est pas écrit, l’addition l’est', () => {
    expect(
      lignesOrdonnance(
        ordonnance(
          {
            correction_optique: {
              prescrit: true,
              od: { sphere: 1, cylindre: null, axe: null },
              og: { sphere: null, cylindre: null, axe: null },
              addition_od: 2,
              addition_og: 2.5,
            },
            notes_generales: 'Antireflets',
          },
          'OPTIQUE',
        ),
      ),
    ).toEqual([
      'Correction optique : OD +1,00 · addition OD +2,00, OG +2,50',
      'Options : Antireflets',
    ]);
  });

  it('un contenu absent ne casse pas, un prescripteur inconnu ne s’invente pas', () => {
    expect(lignesOrdonnance(ordonnance(null as never))).toEqual([]);
    expect(prescripteur(ordonnance({}))).toBeNull();
  });
});
