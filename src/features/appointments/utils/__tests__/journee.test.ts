import { expect, test } from 'vitest';

import type { RendezVous } from '../../types/schemas';
import { presencePassee, resumerJournee } from '../journee';

const rdv = (id: number, heure_debut: string, statut: RendezVous['statut']) =>
  ({ id, heure_debut, statut }) as RendezVous;

test('compte les présents parmi les rendez-vous passés, sans les annulés', () => {
  const journee = resumerJournee(
    [
      rdv(5, '15:00:00', 'en_attente'),
      rdv(4, '14:00:00', 'confirme'),
      rdv(1, '09:00:00', 'present'),
      rdv(2, '10:30:00', 'absent'),
      rdv(3, '11:00:00', 'annule'),
      rdv(6, '16:00:00', 'annule'),
    ],
    new Date(2026, 4, 11, 11, 30),
  );

  expect(journee.maintenus.map(({ id }) => id)).toEqual([1, 2, 4, 5]);
  expect(journee.aVenir.map(({ id }) => id)).toEqual([4, 5]);
  expect(journee).toMatchObject({ passes: 2, presents: 1, enAttente: 1 });
  expect(presencePassee(journee)).toBe('1 présent sur 2 passés');
});

test('avant le premier rendez-vous, aucun compte de présence', () => {
  const journee = resumerJournee(
    [rdv(1, '09:00:00', 'confirme')],
    new Date(2026, 4, 11, 8),
  );
  expect(presencePassee(journee)).toBe('');
});
