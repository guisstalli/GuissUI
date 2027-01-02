import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { driversHandlers } from '@/testing/mocks/handlers/drivers';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor } from '@/testing/test-utils';

import AncienneFicheConducteur from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function ouvrir(id: string, recherche = '') {
  seConnecter('STAFF');
  allerVers(`/conducteurs/${id}${recherche}`, { id });
  rendrePage(<AncienneFicheConducteur />);
}

beforeEach(() => {
  routeur.replace.mockReset();
  server.use(...driversHandlers);
});

describe('Ancienne adresse /conducteurs/[id]', () => {
  test('renvoie vers la fiche du PATIENT, pas vers le même numéro', async () => {
    ouvrir('1');
    await waitFor(() =>
      expect(routeur.replace).toHaveBeenCalledWith('/patients/2'),
    );
  });

  test("garde l'onglet et la demande de modification", async () => {
    ouvrir('1', '?tab=examens&edit=true&autre=x');
    await waitFor(() =>
      expect(routeur.replace).toHaveBeenCalledWith(
        '/patients/2?tab=examens&edit=true',
      ),
    );
  });

  test('un dossier disparu le dit et mène à la liste', async () => {
    ouvrir('999');
    expect(await screen.findByText(/n'existe plus/)).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Voir les patients' }),
    ).toHaveAttribute('href', '/patients');
    expect(routeur.replace).not.toHaveBeenCalled();
  });

  test('une panne se réessaie', async () => {
    server.use(
      http.get(
        `${env.API_URL}/conducteurs/1/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir('1');
    expect(
      await screen.findByText("La fiche n'a pas pu être chargée."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
});
