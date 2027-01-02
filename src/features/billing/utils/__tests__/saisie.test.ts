import { describe, expect, test } from 'vitest';

import type { Prestation } from '../../types/schemas';
import {
  corpsFacture,
  erreursFacture,
  lignePrestation,
  lignesDuBrouillon,
  type SaisieFacture,
  totalSaisi,
} from '../saisie-facture';
import {
  avisPaiement,
  corpsPaiement,
  erreursPaiement,
  messageEncaisse,
  paiementVide,
} from '../saisie-paiement';

const texte = (valeur: string | undefined) => valeur?.replace(/\s/g, ' ');

const CONSULTATION: Prestation = {
  id: 1,
  libelle: 'Consultation',
  description: '',
  prix: '10000.00',
  prix_display: '10 000 FCFA',
  is_active: true,
};
const libre = { prestation_id: null, libelle: 'Lunettes', prix: '5 000' };

const saisie = (changement: Partial<SaisieFacture> = {}): SaisieFacture => ({
  source: 'libre',
  rdv: null,
  nom: 'Exemple',
  prenom: 'Awa',
  telephone: '77 123 45 67',
  lignes: [lignePrestation(CONSULTATION)],
  notes: '',
  ...changement,
});

describe('saisie d’une facture', () => {
  test('le total suit les quantités et la ligne libre', () => {
    expect(
      totalSaisi([
        { ...lignePrestation(CONSULTATION), quantite: '2' },
        { ...libre, quantite: '1' },
      ]),
    ).toBe(25000);
  });

  test.each([
    [{ nom: '' }, { patient: 'Indiquez le nom et le prénom du patient.' }],
    [
      { telephone: '77 12' },
      { telephone: 'Numéro invalide : 9 chiffres, ex. 77 123 45 67.' },
    ],
    [
      { source: 'rdv' as const },
      { patient: 'Choisissez le rendez-vous, ou « Sans rendez-vous ».' },
    ],
    [{ lignes: [] }, { lignes: 'Choisissez au moins une prestation.' }],
    [
      { lignes: [{ ...lignePrestation(CONSULTATION), quantite: '0' }] },
      { lignes: 'Quantité : un nombre entier, au moins 1.' },
    ],
    [
      { lignes: [{ ...libre, prix: '0', quantite: '1' }] },
      {
        lignes: 'Ligne libre : indiquez le libellé et un prix supérieur à 0.',
      },
    ],
    [
      { lignes: [{ ...libre, prix: '5000.00', quantite: '1' }] },
      {
        lignes:
          'Ligne libre : écrivez le prix en chiffres, avec une virgule pour les centimes.',
      },
    ],
  ])('refuse %j', (changement, erreurs) => {
    expect(erreursFacture(saisie(changement), 1)).toEqual(erreurs);
  });

  test('demande le site quand aucun n’est connu', () => {
    expect(erreursFacture(saisie(), undefined)).toEqual({
      site: 'Choisissez le site de la facture.',
    });
  });

  test('sans rendez-vous, envoie l’identité et le prix affiché', () => {
    expect(corpsFacture(saisie(), 3)).toEqual({
      site_id: 3,
      patient_nom: 'Exemple',
      patient_prenom: 'Awa',
      patient_phone: '+221771234567',
      lignes: [
        {
          prestation_id: 1,
          description: 'Consultation',
          quantite: 1,
          prix_unitaire: '10000',
        },
      ],
      notes: '',
    });
  });

  test('avec rendez-vous, laisse l’API reprendre l’identité', () => {
    const corps = corpsFacture(
      saisie({ source: 'rdv', rdv: 8, nom: '', prenom: '', telephone: '' }),
      3,
    );
    expect(corps).toMatchObject({ rendez_vous_id: 8, site_id: 3 });
    expect(corps).not.toHaveProperty('patient_nom');
  });

  test('un brouillon garde ses prix ; une prestation retirée devient libre', () => {
    const ligne = {
      id: 1,
      prestation_libelle: null,
      description: 'Consultation',
      quantite: 2,
      prix_unitaire: '8000.00',
      montant: '16000.00',
    };
    expect(
      lignesDuBrouillon(
        {
          lignes: [
            { ...ligne, prestation_id: 1 },
            { ...ligne, prestation_id: 99 },
          ],
        },
        [CONSULTATION],
      ),
    ).toEqual([
      {
        prestation_id: 1,
        libelle: 'Consultation',
        prix: '8000',
        quantite: '2',
      },
      {
        prestation_id: null,
        libelle: 'Consultation',
        prix: '8000',
        quantite: '2',
      },
    ]);
  });
});

describe('saisie d’un paiement', () => {
  const payer = (montant: string | null) => ({ ...paiementVide(), montant });

  test('non touché, le montant est celui qui est dû', () => {
    expect(corpsPaiement(payer(null), 12000)).toMatchObject({
      montant: '12000',
      mode: 'especes',
    });
    expect(avisPaiement(payer(null), 12000)).toBeUndefined();
  });

  test('signale un paiement partiel ou trop élevé, sans bloquer', () => {
    expect(texte(avisPaiement(payer('5000'), 12000))).toBe(
      'Paiement partiel : la facture reste « À payer », reste 7 000 F CFA.',
    );
    expect(texte(avisPaiement(payer('15000'), 12000))).toBe(
      'Dépasse le montant dû de 3 000 F CFA.',
    );
    expect(erreursPaiement(payer('5000'), 12000)).toEqual({});
  });

  test.each(['5000.00', 'dix'])('« %s » : dit comment l’écrire', (montant) => {
    expect(erreursPaiement(payer(montant), 12000)).toEqual({
      montant:
        'Écrivez le montant en chiffres, avec une virgule pour les centimes.',
    });
  });

  test.each(['0', ''])('refuse « %s »', (montant) => {
    expect(erreursPaiement(payer(montant), 12000)).toEqual({
      montant: 'Indiquez un montant supérieur à 0.',
    });
  });

  test('dit ce qui reste', () => {
    expect(texte(messageEncaisse(5000, 12000))).toBe(
      'Encaissé : 5 000 F CFA · reste 7 000 F CFA',
    );
    expect(texte(messageEncaisse(12000, 12000))).toBe(
      'Encaissé : 12 000 F CFA',
    );
  });
});
