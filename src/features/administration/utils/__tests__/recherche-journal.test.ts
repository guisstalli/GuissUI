import { describe, expect, test } from 'vitest';

import type { Compte } from '../../types/schemas';
import { lireJour, proposer } from '../recherche-journal';

const compte = (id: number, prenom: string): Compte => ({
  id,
  email: `${prenom}@exemple.test`.toLowerCase(),
  role: 'STAFF',
  is_active: true,
  user_profile: { first_name: prenom, last_name: 'Essai' },
});

describe('lireJour', () => {
  test.each([
    ['26/10/2026', '2026-10-26'],
    ['5/1/2027', '2027-01-05'],
    ['26/10', '2026-10-26'],
    ['02/01', '2027-01-02'],
    ['31/02/2026', null],
    ['26', null],
    ['facture', null],
  ])('« %s » le 2 janvier 2027 : %s', (texte, attendu) => {
    expect(lireJour(texte, '2027-01-02')).toBe(attendu);
  });
});

describe('proposer', () => {
  const comptes = [compte(1, 'Élise'), compte(2, 'Awa')];
  const sujets = [{ libelle: 'Connexion', filtre: 'LOGIN' }];

  test('cherche sans accent ni majuscule, dans les noms et les actions', () => {
    expect(proposer('elise', comptes, sujets)).toEqual([
      { cle: 'compte-1', libelle: 'Élise Essai', compte: 1 },
    ]);
    expect(proposer('CONNEX', comptes, sujets)).toEqual([
      { cle: 'sujet-Connexion', libelle: 'Connexion', sujet: 'LOGIN' },
    ]);
    expect(proposer('essai', comptes, sujets)).toHaveLength(2);
  });

  test('une seule lettre ne cherche rien', () => {
    expect(proposer('a', comptes, sujets)).toEqual([]);
  });
});
