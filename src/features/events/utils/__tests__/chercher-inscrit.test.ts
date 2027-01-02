import { expect, test } from 'vitest';

import type { Inscription } from '../../types/inscription';
import { correspond } from '../chercher-inscrit';

const AWA: Inscription = {
  id: 1,
  numero_inscription: 'INS-2026-014',
  nom: 'Guèye',
  prenom: 'Awa',
  phone_number: '+221771234567',
  statut: 'inscrit',
  presente_at: null,
};

test.each([
  ['', true],
  ['gueye', true],
  ['Guèye Awa', true],
  ['awa diop', false],
  ['77 123 45 67', true],
  ['+221 77.123.45.67', true],
  ['123-45', true],
  ['014', true],
  ['ins-2026-014', true],
  ['99', false],
  ['+', false],
])('« %s » trouve la personne : %s', (recherche, attendu) => {
  expect(correspond(AWA, recherche)).toBe(attendu);
});

test('une personne sans téléphone se trouve par son nom', () => {
  const sans = { ...AWA, phone_number: null };
  expect(correspond(sans, 'awa')).toBe(true);
  expect(correspond(sans, '77')).toBe(false);
});
