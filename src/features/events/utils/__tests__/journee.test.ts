import { describe, expect, test } from 'vitest';

import type { EventPublic } from '@/features/events/types/schemas';
import { mockPublicEvents } from '@/testing/mocks/handlers/events';

import {
  afficheDe,
  entreeAgenda,
  estPour,
  etatJournee,
  lienInscription,
  lieuComplet,
  places,
  pourQui,
  quand,
} from '../journee';

const journee = (champs: Partial<EventPublic> = {}): EventPublic => ({
  ...mockPublicEvents[0]!,
  date_event: '2999-01-05',
  ...champs,
});
const sansInsecable = (texte: string) => texte.replace(/\u00a0/g, ' ');

describe('etatJournee', () => {
  test.each([
    [{}, 'ouverte'],
    [{ places_restantes: null }, 'ouverte'],
    [{ places_restantes: 0 }, 'complete'],
    [{ date_event: '2020-01-01' }, 'passee'],
    [{ date_event: '2020-01-01', date_fin: '2999-01-01' }, 'ouverte'],
    [{ statut: 'termine' }, 'passee'],
    [{ statut: 'annule', places_restantes: 0 }, 'annulee'],
  ] as const)('%j est « %s »', (champs, attendu) => {
    expect(etatJournee(journee(champs))).toBe(attendu);
  });
});

test('estPour sépare les conducteurs des autres adultes', () => {
  const conducteurs = journee({ pour_conducteurs: true });
  expect(estPour(conducteurs, 'conducteurs')).toBe(true);
  expect(estPour(conducteurs, 'adultes')).toBe(false);
  const tous = journee({ pour_conducteurs: false, type_examen: 'les_deux' });
  expect(estPour(tous, 'enfants')).toBe(true);
  expect(estPour(tous, 'conducteurs')).toBe(false);
  const enfants = journee({ pour_conducteurs: false, type_examen: 'enfant' });
  expect(estPour(enfants, 'enfants')).toBe(true);
  expect(estPour(enfants, 'adultes')).toBe(false);
  expect(pourQui(conducteurs)).toBe('Conducteurs');
  expect(pourQui(tous)).toBe('Adultes et enfants');
});

test('quand écrit la date et les heures, sur un ou plusieurs jours', () => {
  expect(sansInsecable(quand(journee({ date_event: '2027-01-16' })))).toBe(
    'Samedi 16 janvier 2027, de 8 h à 17 h',
  );
  expect(
    sansInsecable(
      quand(journee({ date_event: '2027-01-16', date_fin: '2027-01-17' })),
    ),
  ).toBe('Du samedi 16 janvier, 8 h, au dimanche 17 janvier 2027, 17 h');
});

test('lieuComplet ne répète pas la ville', () => {
  expect(lieuComplet(journee({ lieu: 'Gare de Thiès', ville: 'Thiès' }))).toBe(
    'Gare de Thiès',
  );
  expect(lieuComplet(journee({ lieu: 'Foyer', ville: 'Mbour' }))).toBe(
    'Foyer, Mbour',
  );
});

test('places compte ce qui reste', () => {
  expect(places(journee({ places_restantes: 42, capacite_max: 150 }))).toEqual({
    libres: '42 places',
    total: 'sur 150',
    pourcent: 72,
  });
  expect(places(journee({ places_restantes: 1, capacite_max: null }))).toEqual({
    libres: '1 place',
    total: '',
    pourcent: null,
  });
  expect(places(journee({ places_restantes: null }))).toBeNull();
});

test('l’affiche dit l’état avant la gratuité', () => {
  expect(afficheDe(journee({ gratuit: true })).etiquette).toBe('Gratuit');
  expect(afficheDe(journee()).etiquette).toBeUndefined();
  expect(
    afficheDe(journee({ gratuit: true, places_restantes: 0 })).etiquette,
  ).toBe('Complet');
  expect(afficheDe(journee({ statut: 'annule' }))).toMatchObject({
    etiquette: 'Annulée',
    etat: 'annulee',
  });
});

test('l’adresse externe remplace le formulaire, seulement en https', () => {
  const externe = 'https://inscription.exemple.test/x';
  expect(
    lienInscription(journee({ lien_inscription_externe: externe })),
  ).toEqual({ href: externe, externe: true });
  for (const refusee of ['', 'javascript:alert(1)']) {
    expect(
      lienInscription(journee({ lien_inscription_externe: refusee })).externe,
    ).toBe(false);
  }
});

test('l’agenda porte le numéro d’inscription', () => {
  expect(entreeAgenda(journee(), 'INS-1')).toMatchObject({
    identifiant: 'INS-1',
    description: "Numéro à montrer à l'accueil : INS-1",
  });
  expect(entreeAgenda(journee()).description).toBeUndefined();
});
