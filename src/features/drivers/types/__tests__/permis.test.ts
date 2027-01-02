import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  avisPermis,
  champsVisibles,
  DEFINITIONS_PERMIS,
  erreursPermis,
  lirePermis,
  PERMIS_VIDE,
  permisDepuisFiche,
  permisPourApi,
  type PermisSaisie,
} from '../permis';
import {
  DriverCreateSchema,
  REGIONS,
  SERVICE_VALUES,
  TYPE_PERMIS_VALUES,
} from '../schemas';

const COMPLET: PermisSaisie = {
  numero_permis: 'DK-2010-000001',
  type_permis: 'Leger',
  autre_type_permis: '',
  date_delivrance_permis: '2010-01-01',
  date_peremption_permis: '2030-01-01',
  annees_experience: '10',
  transporteur_professionnel: 'non',
  service: 'Prive',
  type_vehicule_conduit: 'Leger',
  type_instruction_suivie: 'Française',
  niveau_instruction: 'Secondaire',
  zone_de_residence: 'Dakar',
  prise_en_charge: '',
};
const NAISSANCE = '1985-06-10';

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-06-15T10:00:00') }));
afterEach(() => vi.useRealTimers());

describe('erreursPermis', () => {
  test('un permis vide exige tout, sauf la prise en charge et la précision', () => {
    const manquants = Object.keys(erreursPermis(PERMIS_VIDE)).sort();
    const attendus = DEFINITIONS_PERMIS.map(({ champ }) => champ)
      .filter((c) => c !== 'prise_en_charge' && c !== 'autre_type_permis')
      .sort();
    expect(manquants).toEqual(attendus);
  });

  test('un permis complet passe', () => {
    expect(erreursPermis(COMPLET, NAISSANCE)).toEqual({});
  });

  test.each(['', '   '])(
    '« Autres » exige une précision (reçu « %s »)',
    (precision) => {
      const permis = {
        ...COMPLET,
        type_permis: 'Autres',
        autre_type_permis: precision,
      };
      expect(erreursPermis(permis).autre_type_permis).toMatch(/précisez/i);
    },
  );

  test.each([
    ['2009-12-31', true],
    ['2010-01-01', true],
    ['2010-01-02', false],
  ])("l'expiration suit la délivrance (%s)", (expiration, refusee) => {
    const { date_peremption_permis: erreur } = erreursPermis({
      ...COMPLET,
      date_peremption_permis: expiration,
    });
    expect(Boolean(erreur)).toBe(refusee);
  });

  test('refuse une délivrance à venir ou avant la naissance', () => {
    expect(
      erreursPermis({
        ...COMPLET,
        date_delivrance_permis: '2026-06-16',
      }).date_delivrance_permis,
    ).toMatch(/après aujourd'hui/);
    expect(
      erreursPermis(
        { ...COMPLET, date_delivrance_permis: '1980-01-01' },
        NAISSANCE,
      ).date_delivrance_permis,
    ).toMatch(/avant la naissance/);
  });

  test.each([
    ['0', false],
    ['-1', true],
    ['7,5', true],
    ['abc', true],
  ])("années d'expérience « %s »", (annees, refusee) => {
    const erreurs = erreursPermis({ ...COMPLET, annees_experience: annees });
    expect('annees_experience' in erreurs).toBe(refusee);
  });

  test('un numéro de plus de 15 caractères est refusé', () => {
    expect(
      erreursPermis({ ...COMPLET, numero_permis: '1234567890123456' })
        .numero_permis,
    ).toMatch(/15 caractères/);
  });
});

describe('avisPermis — signale sans bloquer', () => {
  test('permis expiré', () => {
    expect(
      avisPermis({ ...COMPLET, date_peremption_permis: '2026-06-14' }),
    ).toEqual({ date_peremption_permis: 'Permis expiré le 14/06/2026.' });
  });

  test('délivré avant 18 ans', () => {
    expect(
      avisPermis(
        { ...COMPLET, date_delivrance_permis: '2003-06-09' },
        NAISSANCE,
      ).date_delivrance_permis,
    ).toBe('Permis délivré avant 18 ans.');
  });

  test("plus d'années de conduite que l'âge ne le permet (41 ans)", () => {
    const avec = (annees: string) =>
      avisPermis({ ...COMPLET, annees_experience: annees }, NAISSANCE)
        .annees_experience;
    expect(avec('23')).toBeUndefined();
    expect(avec('24')).toMatch(/vérifiez/);
  });

  test("rien à signaler sans date de naissance ni date d'expiration passée", () => {
    expect(avisPermis(COMPLET)).toEqual({});
  });
});

describe('vers et depuis l’API', () => {
  test('convertit les textes, et un blanc en « non renseigné »', () => {
    expect(permisPourApi(COMPLET)).toMatchObject({
      annees_experience: 10,
      transporteur_professionnel: false,
      prise_en_charge: null,
    });
  });

  test('ne garde pas une précision devenue sans objet', () => {
    expect(
      permisPourApi({ ...COMPLET, autre_type_permis: 'Moto' })
        .autre_type_permis,
    ).toBe('');
  });

  test('une fiche lue puis renvoyée ne change pas', () => {
    const fiche = permisPourApi({
      ...COMPLET,
      transporteur_professionnel: 'oui',
      annees_experience: '0',
    });
    expect(permisPourApi(permisDepuisFiche(fiche))).toEqual(fiche);
  });

  test('toutes les valeurs proposées sont acceptées par le schéma', () => {
    const patient = {
      name: 'Awa',
      last_name: 'Essai',
      date_de_naissance: NAISSANCE,
      sex: 'F',
    };
    const refusees = DEFINITIONS_PERMIS.flatMap(({ champ, options = [] }) =>
      options
        .filter(
          ({ valeur }) =>
            !DriverCreateSchema.safeParse({
              ...permisPourApi({ ...COMPLET, [champ]: valeur }),
              patient,
            }).success,
        )
        .map(({ valeur }) => `${champ}=${valeur}`),
    );
    expect(refusees).toEqual([]);
  });
});

describe('affichage', () => {
  const definition = (champ: string) =>
    DEFINITIONS_PERMIS.find((d) => d.champ === champ)!;

  test('les listes portent toutes les valeurs de l’API', () => {
    const valeurs = (champ: string) =>
      definition(champ)
        .options!.map(({ valeur }) => valeur)
        .sort();
    expect(valeurs('zone_de_residence')).toEqual([...REGIONS].sort());
    expect(valeurs('service')).toEqual([...SERVICE_VALUES].sort());
    expect(valeurs('type_permis')).toEqual([...TYPE_PERMIS_VALUES].sort());
  });

  test('écrit les valeurs en français, avec les accents', () => {
    expect(lirePermis(definition('type_permis'), COMPLET)).toBe('Léger');
    expect(lirePermis(definition('service'), COMPLET)).toBe('Privé');
    expect(lirePermis(definition('date_delivrance_permis'), COMPLET)).toBe(
      '01/01/2010',
    );
  });

  test('la précision du type ne se montre que pour « Autres »', () => {
    const montree = (type: string) =>
      champsVisibles({ ...COMPLET, type_permis: type }).some(
        ({ champ }) => champ === 'autre_type_permis',
      );
    expect(montree('Leger')).toBe(false);
    expect(montree('Autres')).toBe(true);
  });
});
