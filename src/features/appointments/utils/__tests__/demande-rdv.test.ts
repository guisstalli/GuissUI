import { describe, expect, test } from 'vitest';

import {
  ceQuiManque,
  CHOIX_VIDE,
  type ChoixRdv,
  motifAffiche,
  motifEnvoye,
} from '../demande-rdv';

const IDENTITE = {
  prenom: 'Awa',
  nom: 'Fall',
  telephone: '77 000 00 00',
  email: '',
  rappel: false,
};
const COMPLET: ChoixRdv = {
  raison: 'examen',
  examen: 'OCT',
  precision: '',
  date: '2027-01-05',
  heure: '10:30',
};

describe('ceQuiManque', () => {
  test.each([
    [{ raison: null }, {}, 'Dites d’abord pourquoi vous venez.'],
    [{ examen: '' }, {}, 'Choisissez l’examen demandé.'],
    [{ examen: 'Autre', precision: ' ' }, {}, 'Précisez l’examen demandé.'],
    [{ date: '' }, {}, 'Choisissez un jour.'],
    [{ heure: '' }, {}, 'Choisissez une heure.'],
    [{}, { prenom: '', nom: ' ' }, 'Il manque le prénom et le nom.'],
    [{}, { nom: '' }, 'Il manque le nom.'],
    [
      {},
      { telephone: '77 000' },
      'Il manque un numéro de téléphone à 9 chiffres.',
    ],
    [{}, { email: 'awa@' }, 'Vérifiez l’adresse e-mail.'],
    [{}, {}, ''],
  ])('%j %j : « %s »', (choix, identite, attendu) => {
    expect(
      ceQuiManque({ ...COMPLET, ...choix }, { ...IDENTITE, ...identite }),
    ).toBe(attendu);
  });
});

test('le motif envoyé garde les valeurs connues du centre', () => {
  expect(motifEnvoye({ ...CHOIX_VIDE, raison: 'premiere' })).toBe(
    'Consultation nouveau malade',
  );
  expect(motifEnvoye({ ...CHOIX_VIDE, raison: 'suivi' })).toBe(
    'Consultation ancien malade',
  );
  expect(motifEnvoye(COMPLET)).toBe('OCT');
  expect(
    motifEnvoye({ ...COMPLET, examen: 'Autre', precision: ' Fond d’œil ' }),
  ).toBe('Fond d’œil');
  expect(motifEnvoye(CHOIX_VIDE)).toBe('');
});

test('le récapitulatif nomme le motif simplement', () => {
  expect(motifAffiche(CHOIX_VIDE)).toBe('Motif à choisir');
  expect(motifAffiche({ ...CHOIX_VIDE, raison: 'suivi' })).toBe(
    'Visite de suivi',
  );
  expect(motifAffiche({ ...CHOIX_VIDE, raison: 'examen' })).toBe(
    'Un examen précis',
  );
  expect(motifAffiche(COMPLET)).toBe('OCT');
});
