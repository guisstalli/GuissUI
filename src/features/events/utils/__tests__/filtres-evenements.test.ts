import { mockStaffEvents } from '@/testing/mocks/handlers/events';

import type { EventStaff } from '../../types/schemas';
import {
  aujourdhui,
  correspond,
  filtreDe,
  lireFiltre,
  repartir,
} from '../filtres-evenements';

const ev = (partiel: Partial<EventStaff>): EventStaff => ({
  ...mockStaffEvents[0],
  date_event: '2027-01-10',
  date_fin: null,
  ...partiel,
});
const JOUR = '2027-01-05';

test('les anciennes adresses mènent à la bonne liste', () => {
  expect(lireFiltre('en_cours')).toBe('en_cours');
  expect(lireFiltre('planifie')).toBe('a_venir');
  expect(lireFiltre('termine')).toBe('passes');
  expect(lireFiltre('annule')).toBe('annules');
  expect(lireFiltre('n-importe-quoi')).toBe('a_venir');
  expect(lireFiltre(undefined)).toBe('a_venir');
});

test('chaque événement va dans une seule liste', () => {
  expect(filtreDe(ev({}), JOUR)).toBe('a_venir');
  expect(filtreDe(ev({ publication: 'brouillon' }), JOUR)).toBe('brouillons');
  expect(
    filtreDe(ev({ publication: 'brouillon', statut: 'annule' }), JOUR),
  ).toBe('annules');
  expect(filtreDe(ev({ statut: 'en_cours' }), JOUR)).toBe('en_cours');
  expect(filtreDe(ev({ statut: 'termine' }), JOUR)).toBe('passes');
});

test('un événement resté planifié passe dans « Passés » après son dernier jour', () => {
  const debut = { date_event: '2027-01-03' };
  expect(filtreDe(ev(debut), JOUR)).toBe('passes');
  expect(filtreDe(ev({ ...debut, date_fin: JOUR }), JOUR)).toBe('a_venir');
});

test('la recherche ignore accents et ordre des mots', () => {
  const event = ev({ titre: 'Dépistage enfants', lieu: 'Mairie de Thiès' });
  expect(correspond(event, 'thies depistage')).toBe(true);
  expect(correspond(event, 'dakar')).toBe(false);
  expect(correspond(event, '')).toBe(true);
});

test('le plus proche d’abord à venir, le plus récent d’abord dans les passés', () => {
  const listes = repartir(
    [
      ev({ id: 1, date_event: '2027-02-01' }),
      ev({ id: 2, date_event: '2027-01-20' }),
      ev({ id: 3, date_event: '2026-01-01' }),
      ev({ id: 4, date_event: '2026-05-01' }),
    ],
    '',
    JOUR,
  );
  expect(listes.a_venir.map((e) => e.id)).toEqual([2, 1]);
  expect(listes.passes.map((e) => e.id)).toEqual([4, 3]);
});

test('la date du jour suit l’heure du poste', () => {
  expect(aujourdhui(new Date(2027, 0, 5, 23, 59))).toBe(JOUR);
});
