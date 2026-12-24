import { afterEach, describe, expect, test, vi } from 'vitest';

import { fichierAgenda, telechargerAgenda } from '../agenda';

const RENDEZ_VOUS = {
  identifiant: 'RDV-1',
  titre: 'Rendez-vous, au centre',
  date: '2027-01-05',
  heureDebut: '10:30',
  heureFin: '11:00:00',
  lieu: 'UFR Santé; Thiès',
  description: 'Numéro RDV-1\nÀ garder',
};

describe('fichierAgenda', () => {
  test('décrit le rendez-vous et protège les caractères réservés', () => {
    const ics = fichierAgenda(RENDEZ_VOUS);
    expect(ics).toContain('DTSTART:20270105T103000Z\r\n');
    expect(ics).toContain('DTEND:20270105T110000Z\r\n');
    expect(ics).toContain('SUMMARY:Rendez-vous\\, au centre\r\n');
    expect(ics).toContain('LOCATION:UFR Santé\\; Thiès\r\n');
    expect(ics).toContain('DESCRIPTION:Numéro RDV-1\\nÀ garder\r\n');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  test('couvre toute la période d’une journée sur plusieurs jours', () => {
    expect(fichierAgenda({ ...RENDEZ_VOUS, dateFin: '2027-01-06' })).toContain(
      'DTEND:20270106T110000Z',
    );
  });
});

describe('telechargerAgenda', () => {
  afterEach(() => vi.restoreAllMocks());

  test('propose le fichier puis libère la mémoire', () => {
    const creer = vi.fn(() => 'blob:agenda');
    const liberer = vi.fn();
    vi.stubGlobal('URL', {
      createObjectURL: creer,
      revokeObjectURL: liberer,
    });
    const clic = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    telechargerAgenda(RENDEZ_VOUS);
    expect(clic).toHaveBeenCalledOnce();
    expect(creer).toHaveBeenCalledOnce();
    expect(liberer).toHaveBeenCalledWith('blob:agenda');
    vi.unstubAllGlobals();
  });
});
