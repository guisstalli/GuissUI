import { signOut } from 'next-auth/react';

import { deconnecter } from '../auth';
import { cleBrouillon, ecrireBrouillon } from '../brouillons-examen';

vi.mock('next-auth/react', () => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
  useSession: vi.fn(),
}));

const IDENTITE = { type: 'adulte', examenId: 10, utilisateurId: '7' } as const;

beforeEach(() => {
  window.sessionStorage.clear();
  ecrireBrouillon(IDENTITE, {
    ocularTension: { od: { valeur: 18, base: 14 } },
  });
});

test('la déconnexion efface les brouillons du poste', async () => {
  vi.mocked(signOut).mockResolvedValue(undefined as never);
  await deconnecter();
  expect(window.sessionStorage).toHaveLength(0);
});

test('une déconnexion qui échoue garde le brouillon', async () => {
  vi.mocked(signOut).mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(deconnecter()).rejects.toThrow();
  expect(window.sessionStorage.getItem(cleBrouillon(IDENTITE))).not.toBeNull();
});
