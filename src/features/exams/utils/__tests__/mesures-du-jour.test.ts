import { describe, expect, test } from 'vitest';

import { drapeauxReserves, lignesSecurite } from '../lignes-securite';
import {
  ecrireVerre,
  type ExamenDetailApi,
  mesuresDuJour,
} from '../mesures-du-jour';

const examen = (donnees: object) => donnees as unknown as ExamenDetailApi;
const adulte = (technique: object, clinique: object = {}) =>
  examen({ technical_examen: technique, clinical_examen: clinique });

const tuile = (nom: string, ...[options]: Parameters<typeof mesuresDuJour>) =>
  mesuresDuJour(options).find((t) => t.nom === nom);

describe('mesures du jour', () => {
  test('une mesure absente se dit « — » et « À compléter », jamais 0', () => {
    const tuiles = mesuresDuJour({
      type: 'adulte',
      examen: examen({}),
      conducteur: true,
    });
    expect(
      tuiles.map(({ nom, valeur, mention }) => [nom, valeur, mention]),
    ).toEqual([
      ['Acuité sans correction', 'OD — · OG —', 'À compléter'],
      ['Acuité avec correction', 'Non renseignée', undefined],
      ['Tension (mmHg)', 'OD — · OG —', 'À compléter'],
      ['Rapport C/D', 'OD — · OG —', undefined],
      ['Réfraction', 'Non saisie', 'À compléter'],
      ['Champ visuel (Esterman)', '—', 'À compléter'],
    ]);
  });

  test('0,05 se lit 1/20, et un 0 se dit avec son stade', () => {
    const acuite = tuile('Acuité sans correction', {
      type: 'adulte',
      conducteur: false,
      examen: adulte({
        visual_acuity: {
          avsc_od: '0.050',
          avsc_og: '0.000',
          avsc_og_stade: 'cld',
        },
      }),
    });
    expect(acuite?.valeur).toBe('OD 1/20 · OG 0 (Compte les doigts)');
    expect(acuite?.mention).toBeUndefined();
  });

  test('l’acuité avec ses lunettes n’est pas donnée pour la correction prescrite', () => {
    const options = {
      type: 'adulte',
      conducteur: false,
      examen: adulte({ visual_acuity: { avac_od: '8', avac_og: '9' } }),
    } as const;
    expect(tuile('Acuité avec ses lunettes', options)?.valeur).toBe(
      'OD 8/10 · OG 9/10',
    );
    expect(tuile('Acuité avec correction', options)).toBeUndefined();
  });

  test('« pas de correction » ne se dit que si on y a répondu', () => {
    const acuite = (correction_prescrite: boolean | null) =>
      tuile('Acuité avec correction', {
        type: 'adulte',
        conducteur: false,
        examen: adulte({ refraction: { correction_prescrite } }),
      })?.valeur;
    expect(acuite(false)).toBe('Pas de correction prescrite');
    expect(acuite(null)).toBe('Non renseignée');
    expect(acuite(true)).toBe('OD — · OG —');
  });

  test('deux copies différentes : celle que l’écran de saisie montre', () => {
    expect(
      tuile('Acuité avec correction', {
        type: 'adulte',
        conducteur: false,
        examen: adulte({
          visual_acuity: { avac_od_prescrite: '6', avac_og_prescrite: '7' },
          refraction: {
            avod_avec_correction_prescrite: '8',
            avog_avec_correction_prescrite: '9',
          },
        }),
      })?.valeur,
    ).toBe('OD 6/10 · OG 7/10');
  });

  test('un seul œil mesuré reste à compléter', () => {
    expect(
      tuile('Tension (mmHg)', {
        type: 'adulte',
        conducteur: false,
        examen: adulte({ ocular_tension: { od: '14', og: null } }),
      }),
    ).toMatchObject({ valeur: 'OD 14 · OG —', mention: 'À compléter' });
  });

  test.each([
    [-1.25, -0.75, 90, '−1,25 (−0,75) 90°'],
    ['1.000', '0.000', null, '+1,00'],
    [0, null, null, '0,00'],
    [null, null, null, null],
  ])('verre %s %s %s', (sphere, cylindre, axe, attendu) => {
    expect(ecrireVerre(sphere, cylindre, axe)).toBe(attendu);
  });

  test('un C/D ou un Esterman élevé n’est en ambre que si l’API le dit', () => {
    const base = {
      type: 'adulte',
      conducteur: true,
      examen: adulte(
        {},
        {
          od: { bp_sg_posterieur: { cd: '0.9' } },
          og: { bp_sg_posterieur: { cd: '0.9' } },
          perimetry: { score_esternmen: '40' },
        },
      ),
    } as const;
    expect(tuile('Rapport C/D', base)).toEqual({
      nom: 'Rapport C/D',
      valeur: 'OD 0,9 · OG 0,9',
    });
    expect(
      tuile('Champ visuel (Esterman)', {
        ...base,
        rappels: ['champ_visuel_deficitaire'],
      }),
    ).toMatchObject({ valeur: '40 % déficitaire', ton: 'alerte' });
  });

  test('enfant : le reflet se lit dans la vision binoculaire, la leucocorie en rouge', () => {
    const reflet = (vision_binoculaire: object | null) =>
      tuile('Reflet pupillaire', {
        type: 'enfant',
        conducteur: false,
        examen: examen({ vision_binoculaire, reflet_pupillaire: 'normal' }),
      });
    expect(reflet(null)).toMatchObject({ valeur: '—', ton: 'alerte' });
    expect(reflet({ reflet_pupillaire: 'rouge' })).toEqual({
      nom: 'Reflet pupillaire',
      valeur: 'Rouge (normal)',
    });
    expect(reflet({ reflet_pupillaire: 'leucocorie' })?.ton).toBe('danger');
  });

  test('enfant : un ancien reflet « anormal » reste signalé, même à un compte sans la conclusion', () => {
    const ancien = examen({
      vision_binoculaire: null,
      reflet_pupillaire: 'anormal',
    });
    expect(
      tuile('Reflet pupillaire', {
        type: 'enfant',
        conducteur: false,
        examen: ancien,
      }),
    ).toMatchObject({ valeur: 'Anormal', ton: 'alerte' });
    expect(lignesSecurite('enfant', ancien)).toHaveLength(1);
    expect(drapeauxReserves('enfant', ancien)).toHaveLength(1);
  });
});
