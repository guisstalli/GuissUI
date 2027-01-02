/**
 * Tests — AnnulerPointageDialog (pointage fait par erreur)
 *
 * Le motif est obligatoire : le journal d'audit dit QUOI a changé, jamais
 * POURQUOI. Le serveur refuse si l'examen ouvert par le pointage contient déjà
 * des données : le dialogue doit alors rester ouvert.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

import { AnnulerPointageDialog } from '../annuler-pointage-dialog';

const URL = `${env.API_URL}/events/5/inscriptions/9/annuler-pointage/`;

function rendre(onClose = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AnnulerPointageDialog
        eventId={5}
        inscriptionId={9}
        participant="Awa Ndiaye"
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return onClose;
}

const confirmer = () =>
  screen.getByRole('button', { name: /^annuler le pointage$/i });

describe('AnnulerPointageDialog', () => {
  test('nomme la personne dont on annule le pointage', () => {
    rendre();

    expect(
      screen.getByText(/annuler le pointage de awa ndiaye/i),
    ).toBeInTheDocument();
  });

  test('sans motif, rien ne part (même avec des espaces)', async () => {
    const appels: string[] = [];
    server.use(
      http.post(URL, () => {
        appels.push('post');
        return HttpResponse.json({});
      }),
    );
    const user = userEvent.setup();
    rendre();

    await user.type(screen.getByLabelText(/^Motif/), '   ');
    await user.click(confirmer());

    expect(screen.getByRole('alert')).toHaveTextContent('Indiquez le motif.');
    expect(appels).toHaveLength(0);
  });

  test('envoie le motif nettoyé puis ferme', async () => {
    const corps: unknown[] = [];
    server.use(
      http.post(URL, async ({ request }) => {
        corps.push(await request.json());
        return HttpResponse.json({ id: 9, statut: 'inscrit' });
      }),
    );
    const user = userEvent.setup();
    const onClose = rendre();

    await user.type(screen.getByLabelText(/^Motif/), '  pointé par erreur ');
    await user.click(confirmer());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(corps).toEqual([{ motif: 'pointé par erreur' }]);
  });

  test('RÉGRESSION : un refus du serveur (examen déjà rempli) laisse le dialogue ouvert', async () => {
    server.use(
      http.post(URL, () =>
        HttpResponse.json(
          {
            detail:
              "Annulation impossible : l'examen ouvert par ce pointage contient déjà des données.",
          },
          { status: 400 },
        ),
      ),
    );
    const user = userEvent.setup();
    const onClose = rendre();

    await user.type(screen.getByLabelText(/^Motif/), 'erreur');
    await user.click(confirmer());

    await waitFor(() => expect(confirmer()).toBeEnabled());
    expect(onClose).not.toHaveBeenCalled();
  });

  test('« Non, garder » ferme sans appeler le serveur', async () => {
    const appels: string[] = [];
    server.use(
      http.post(URL, () => {
        appels.push('post');
        return HttpResponse.json({});
      }),
    );
    const user = userEvent.setup();
    const onClose = rendre();

    await user.click(screen.getByRole('button', { name: 'Non, garder' }));

    expect(onClose).toHaveBeenCalled();
    expect(appels).toHaveLength(0);
  });
});
