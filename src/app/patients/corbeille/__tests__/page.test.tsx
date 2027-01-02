import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  mockPatient2,
  mockPatientChild,
  mockPatientFull,
} from '@/testing/mocks/handlers/patients';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import CorbeillePatientsPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const BASE = `${env.API_URL}/depistage/patients/`;
let fiches: unknown[];
let appels: string[];

beforeEach(() => {
  appels = [];
  fiches = [
    { ...mockPatient2, deleted_at: '2026-06-03T09:00:00Z' },
    { ...mockPatientChild, deleted_at: '2026-06-02T09:00:00Z' },
  ];
  const retirer = (id: unknown) => {
    fiches = fiches.filter((f) => (f as { id: number }).id !== Number(id));
  };
  server.use(
    http.get(`${BASE}deleted/`, () =>
      HttpResponse.json({
        count: fiches.length,
        next: null,
        previous: null,
        results: fiches,
      }),
    ),
    http.post(`${BASE}:id/restore/`, ({ params }) => {
      appels.push(`restore ${params.id}`);
      retirer(params.id);
      return HttpResponse.json({ ...mockPatientFull, id: Number(params.id) });
    }),
    http.delete(`${BASE}:id/hard-delete/`, ({ params }) => {
      appels.push(`hard-delete ${params.id}`);
      retirer(params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

function afficher(role: Role = 'DOCTEUR') {
  seConnecter(role);
  return rendrePage(<CorbeillePatientsPage />);
}

describe('Corbeille commune des patients', () => {
  test('réunit enfants et conducteurs, avec leur type et la date', async () => {
    afficher();
    const ligne = await screen.findByRole('row', { name: /Oumar Ndiaye/ });
    expect(within(ligne).getByText('Conducteur')).toBeVisible();
    expect(within(ligne).getByText('03/06/2026')).toBeVisible();
    expect(
      within(screen.getByRole('row', { name: /Fatou Sow/ })).getByText(
        'Enfant',
      ),
    ).toBeVisible();
  });

  test('« Restaurer » agit tout de suite et la ligne part', async () => {
    const user = afficher('DATA_ENTRY');
    await user.click(
      await screen.findByRole('button', {
        name: 'Restaurer la fiche de Oumar Ndiaye',
      }),
    );
    await waitFor(() => expect(appels).toEqual(['restore 2']));
    await waitFor(() =>
      expect(screen.queryByText('Oumar Ndiaye')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Fatou Sow')).toBeVisible();
  });

  test('vide', async () => {
    fiches = [];
    afficher();
    expect(await screen.findByText('La corbeille est vide')).toBeVisible();
  });

  test('un échec ne se lit pas « vide »', async () => {
    server.use(
      http.get(
        `${BASE}deleted/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    afficher();
    expect(
      await screen.findByText("La corbeille n'a pas pu être chargée."),
    ).toBeVisible();
    expect(screen.queryByText('La corbeille est vide')).not.toBeInTheDocument();
  });
});

describe('Corbeille — effacer pour toujours', () => {
  test("le super-utilisateur réécrit le nom avant que l'effacement parte", async () => {
    const user = afficher('SUPERUSER');
    await user.click(
      await screen.findByRole('button', {
        name: 'Supprimer définitivement la fiche de Fatou Sow',
      }),
    );
    const question = screen.getByRole('alertdialog');
    const valider = within(question).getByRole('button', {
      name: 'Supprimer définitivement',
    });
    await user.click(valider);
    expect(within(question).getByRole('alert')).toHaveTextContent(
      'Écrivez exactement « Fatou Sow ».',
    );
    expect(appels).toEqual([]);

    await user.type(within(question).getByRole('textbox'), 'fatou sow');
    await user.click(valider);
    await waitFor(() => expect(appels).toEqual(['hard-delete 3']));
  });

  test.each<Role>(['DOCTEUR', 'STAFF', 'DATA_ENTRY'])(
    '%s ne peut que restaurer',
    async (role) => {
      afficher(role);
      await screen.findByText('Fatou Sow');
      expect(
        screen.queryByRole('button', { name: /définitivement/ }),
      ).not.toBeInTheDocument();
    },
  );

  test("le technicien n'a pas la corbeille", async () => {
    afficher('TECHNICIEN');
    expect(
      await screen.findByText("Vous n'avez pas accès à cette page"),
    ).toBeVisible();
    expect(screen.queryByText('Fatou Sow')).not.toBeInTheDocument();
  });
});
