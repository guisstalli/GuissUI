import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { adminHandlers, mockFicheCompte } from '@/testing/mocks/handlers/admin';
import { server } from '@/testing/mocks/server';

import { UsersTable } from '../users-table';

vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  getSession: vi.fn().mockResolvedValue(null),
  signOut: vi.fn().mockResolvedValue(undefined),
}));

const BASE = 'http://localhost:8000/users/:id/compte/';

/** Garde le corps de chaque écriture envoyée au serveur. */
function espionner() {
  const envois: { url: string; corps: unknown }[] = [];
  const noter = async ({ request }: { request: Request }) => {
    const texte = await request.text();
    envois.push({
      url: new URL(request.url).pathname,
      corps: texte ? JSON.parse(texte) : null,
    });
    return new HttpResponse(null, { status: 204 });
  };
  server.use(
    http.patch(BASE, noter),
    http.put(`${BASE}applications/:application/`, noter),
    http.post(`${BASE}:action/`, noter),
    http.put('http://localhost:8000/users/:id/sites/', noter),
  );
  return envois;
}

async function ouvrir(fiche = mockFicheCompte) {
  server.use(http.get(BASE, () => HttpResponse.json(fiche)));
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <UsersTable />
    </QueryClientProvider>,
  );
  await userEvent.click(
    await screen.findByRole('button', {
      name: 'Gérer le compte de bob@guiss.sn',
    }),
  );
  await screen.findByRole('dialog', { name: 'Bob Martin' });
}

beforeEach(() => server.use(...adminHandlers));

describe('GererCompte', () => {
  test("n'envoie que les champs modifiés et annonce la déconnexion", async () => {
    const envois = espionner();
    await ouvrir();

    await userEvent.selectOptions(
      await screen.findByLabelText("Rôle dans l'application"),
      'TECHNICIEN',
    );
    expect(screen.getByRole('status')).toHaveTextContent('déconnectée');
    await userEvent.click(
      screen.getByRole('button', { name: 'Enregistrer la fiche' }),
    );

    await waitFor(() =>
      expect(envois).toEqual([
        { url: '/users/2/compte/', corps: { role: 'TECHNICIEN' } },
      ]),
    );
  });

  test("donne puis retire l'accès au site", async () => {
    const envois = espionner();
    await ouvrir({
      ...mockFicheCompte,
      applications: [
        { ...mockFicheCompte.applications[0], acces: 'site-editeur' },
      ],
    });
    const acces = await screen.findByLabelText('Administration du site public');

    expect(acces).toHaveValue('site-editeur');
    await userEvent.selectOptions(acces, 'Aucun accès');

    await waitFor(() =>
      expect(envois).toEqual([
        {
          url: '/users/2/compte/applications/guiss-cms/',
          corps: { acces: null },
        },
      ]),
    );
  });

  test.each([
    ['Envoyer le lien', 'mot-de-passe'],
    ['Réinitialiser', 'second-facteur'],
    ['Déconnecter', 'deconnexion'],
  ])('« %s » demande confirmation avant d’agir', async (bouton, action) => {
    const envois = espionner();
    await ouvrir();

    await userEvent.click(await screen.findByRole('button', { name: bouton }));
    expect(envois).toEqual([]);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmer' }),
    );

    await waitFor(() =>
      expect(envois.map((e) => e.url)).toEqual([`/users/2/compte/${action}/`]),
    );
  });

  test('rattache à un lieu de plus', async () => {
    const envois = espionner();
    await ouvrir();

    await userEvent.click(await screen.findByLabelText('Site exemple B'));
    await userEvent.click(
      screen.getByRole('button', { name: 'Enregistrer les lieux' }),
    );

    await waitFor(() =>
      expect(envois[0]).toEqual({
        url: '/users/2/sites/',
        corps: { site_ids: [1, 2] },
      }),
    );
  });

  test('propose de créer le compte unique manquant', async () => {
    const envois = espionner();
    await ouvrir({
      ...mockFicheCompte,
      compte_unique: { ...mockFicheCompte.compte_unique, lie: false },
      applications: [],
    });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Créer son compte unique' }),
    );

    await waitFor(() => expect(envois[0].url).toBe('/users/2/compte/unique/'));
  });

  test('dit que le service de connexion ne répond pas', async () => {
    await ouvrir({
      ...mockFicheCompte,
      compte_unique: {
        ...mockFicheCompte.compte_unique,
        joignable: false,
        second_facteur: null,
      },
      applications: [],
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('ne répond pas');
  });

  test('sans droit de modifier, la fiche reste en lecture', async () => {
    await ouvrir({
      ...mockFicheCompte,
      peut_modifier: false,
      peut_changer_role_et_email: false,
      peut_donner_acces: false,
    });

    expect(await screen.findByLabelText('Prénom')).toBeDisabled();
    expect(
      screen.getByLabelText('Administration du site public'),
    ).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /enregistrer/i }),
    ).not.toBeInTheDocument();
  });
});
