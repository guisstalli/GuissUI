import { mockStaffEvents } from '@/testing/mocks/handlers/events';

import type { EventStaff } from '../../types/schemas';
import {
  aujourdhui,
  lireFiltre,
  repartir,
  resumer,
} from '../filtres-evenements';

const ev = (partiel: Partial<EventStaff>): EventStaff => ({
  ...mockStaffEvents[0],
  ...partiel,
});

test('lit le filtre de l’adresse, anciennes valeurs comprises', () => {
  expect(lireFiltre('en_cours')).toBe('en_cours');
  expect(lireFiltre('a_venir')).toBe('planifies');
  expect(lireFiltre('brouillons')).toBe('planifies');
  expect(lireFiltre('termine')).toBe('passes');
  expect(lireFiltre('annules')).toBe('passes');
  expect(lireFiltre('n-importe-quoi')).toBe('tous');
  expect(lireFiltre(undefined)).toBe('tous');
});

test('range par état : en cours, prochain planifié, dernier passé', () => {
  const listes = repartir([
    ev({ id: 1, date_event: '2026-06-20' }),
    ev({ id: 2, date_event: '2026-06-12', publication: 'brouillon' }),
    ev({ id: 3, date_event: '2026-06-01', statut: 'termine' }),
    ev({ id: 4, date_event: '2026-06-05', statut: 'annule' }),
    ev({ id: 5, date_event: '2026-06-10', statut: 'en_cours' }),
  ]);

  expect(listes.planifies.map((e) => e.id)).toEqual([2, 1]);
  expect(listes.passes.map((e) => e.id)).toEqual([4, 3]);
  expect(listes.tous.map((e) => e.id)).toEqual([5, 2, 1, 4, 3]);
  expect(resumer(listes)).toBe("1 en cours aujourd'hui · 2 planifiés");
});

test('la date du jour est celle du poste', () => {
  expect(aujourdhui(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
});
