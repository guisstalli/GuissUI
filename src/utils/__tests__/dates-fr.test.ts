import { describe, expect, test, vi } from 'vitest';

import {
  aujourdhui,
  dateLongue,
  enMajuscule,
  jourCourt,
  libelleSemaine,
  lundiDeLaSemaine,
  moisEtAnnee,
  nomDuJour,
  plusJours,
} from '../dates-fr';

describe('dates en français', () => {
  test('écrit la date en toutes lettres', () => {
    expect(dateLongue('2027-01-16')).toBe('samedi 16 janvier');
    expect(dateLongue('2027-01-16', { annee: true })).toBe(
      'samedi 16 janvier 2027',
    );
    expect(dateLongue('2027-01-01')).toBe('vendredi 1er janvier');
    expect(dateLongue('')).toBe('');
    expect(moisEtAnnee('2027-01-16')).toBe('janvier 2027');
    expect(nomDuJour('2027-01-16')).toBe('samedi');
    expect(enMajuscule('samedi')).toBe('Samedi');
    expect(jourCourt('2027-01-05')).toEqual({ nom: 'mar.', numero: '5' });
  });

  test('retrouve le lundi, même le dimanche et au changement d’année', () => {
    expect(lundiDeLaSemaine('2027-01-05')).toBe('2027-01-04');
    expect(lundiDeLaSemaine('2027-01-04')).toBe('2027-01-04');
    expect(lundiDeLaSemaine('2027-01-03')).toBe('2026-12-28');
    expect(plusJours('2026-12-28', 7)).toBe('2027-01-04');
  });

  test('nomme la semaine', () => {
    expect(libelleSemaine('2027-01-04', '2027-01-08')).toBe('4 au 8 janvier');
    expect(libelleSemaine('2026-12-28', '2027-01-01')).toBe(
      '28 décembre au 1er janvier',
    );
  });

  test('aujourd’hui est lu à l’heure de Dakar', () => {
    vi.useFakeTimers({ now: new Date('2027-01-04T23:30:00Z') });
    expect(aujourdhui()).toBe('2027-01-04');
    vi.useRealTimers();
  });
});
