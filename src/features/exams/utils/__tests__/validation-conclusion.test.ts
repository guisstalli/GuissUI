/**
 * PRE-8 : l'agent de saisie PRÉPARE la conclusion, un médecin la VALIDE.
 */
import { describe, expect, test } from 'vitest';

import type { ConclusionApi } from '../../types/api-schemas';
import {
  conclusionAEnregistrer,
  conclusionAViser,
  conclusionARevalider,
  conclusionEstAValider,
  extraireConclusionNonValidee,
  libelleValidation,
} from '../conclusion-status';

const preparee: ConclusionApi = {
  observation: 'Myopie légère',
  statut_validation: 'a_valider',
};
const ancienne: ConclusionApi = {
  observation: 'Normal',
  statut_validation: 'validee',
  valide_par: null,
  a_viser: true,
};
const revalidation: ConclusionApi = {
  ...preparee,
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
};
const validee: ConclusionApi = {
  observation: 'Normal',
  statut_validation: 'validee',
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
  a_viser: false,
  valide_le: '2026-12-16T10:00:00Z',
};

describe('statut d’une conclusion', () => {
  test('« à valider » se lit sur statut_validation seul', () => {
    expect(conclusionEstAValider(preparee)).toBe(true);
    expect(conclusionEstAValider({ statut_validation: 'a_valider' })).toBe(
      true,
    );
    expect(conclusionEstAValider(validee)).toBe(false);
    // Rétrocompatibilité : une conclusion sans statut n'est jamais invalidée.
    expect(conclusionEstAValider({ observation: 'Normal' })).toBe(false);
    expect(conclusionEstAValider(null)).toBe(false);
  });

  test('« à viser » : se lit sur le booléen a_viser de l’API', () => {
    expect(conclusionAViser(ancienne)).toBe(true);
    expect(conclusionAViser(validee)).toBe(false);
    // `valide_par` vide ne suffit plus : seul l'API sait si la saisie en est l'auteur.
    expect(conclusionAViser({ observation: 'Normal', valide_par: null })).toBe(
      false,
    );
  });

  test('« à revalider » : déjà visée, repassée à valider', () => {
    expect(conclusionARevalider(revalidation)).toBe(true);
    expect(conclusionARevalider(preparee)).toBe(false);
  });

  test('libellé de validation : « Validée par Dr X le … »', () => {
    expect(libelleValidation(validee)).toMatch(
      /^Validée par Dr Aïssatou Wane le \d{2}\/\d{2}\/2026$/,
    );
    expect(libelleValidation(preparee)).toBeNull();
  });

  test('le libellé affiche nom_affiche tel quel, sans « Dr » ajouté', () => {
    expect(
      libelleValidation({
        ...validee,
        valide_par: { id: 9, nom_affiche: 'Médecin #9' },
      }),
    ).toMatch(/^Validée par Médecin #9 le /);
    expect(
      libelleValidation({
        ...validee,
        valide_par: { id: 9, nom_affiche: 'Aïssatou Wane' },
      }),
    ).toMatch(/^Validée par Aïssatou Wane le /);
  });

  test('erreur 400 conclusion_non_validee reconnue', () => {
    expect(
      extraireConclusionNonValidee({
        data: { code: 'conclusion_non_validee' },
      }),
    ).toBe('La conclusion doit être validée par un médecin');
    expect(
      extraireConclusionNonValidee({
        data: { code: 'conclusion_non_validee', detail: 'Validez d’abord.' },
      }),
    ).toBe('Validez d’abord.');
    expect(
      extraireConclusionNonValidee({ data: { code: 'autre' } }),
    ).toBeNull();
  });

  test.each([
    ['modifiée', true, validee, 'DATA_ENTRY', true],
    ['préparée, un médecin termine', false, preparee, 'DOCTEUR', true],
    ['préparée, la saisie termine', false, preparee, 'DATA_ENTRY', false],
    ['à viser, non modifiée', false, ancienne, 'DOCTEUR', false],
    ['validée, non modifiée', false, validee, 'DOCTEUR', false],
    ['absente', false, null, 'DOCTEUR', false],
  ])(
    'avant la fin, conclusion %s',
    (_, modifiee, enregistree, role, attendu) => {
      expect(conclusionAEnregistrer({ modifiee, enregistree, role })).toBe(
        attendu,
      );
    },
  );
});
