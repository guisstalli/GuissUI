import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

import { ListeSignalements } from '../liste-signalements';

const signalement = (surcharge: Record<string, unknown> = {}) => ({
  id: 5,
  type_examen: 'adulte',
  examen_id: 12,
  constat: '',
  profil_destinataire: 'medecin',
  destinataire: null,
  message: 'À rattacher au site de Thiès',
  auteur: { id: 3, nom: 'A. F.' },
  statut: 'ouvert',
  traite_par: null,
  traite_le: null,
  created: '2026-12-15T10:00:00Z',
  ...surcharge,
});

const page = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

function rendre() {
  return rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ListeSignalements />
    </QueryClientProvider>,
  );
}

describe('Mes signalements', () => {
  test('les reçus sont affichés par défaut, avec leur auteur et un lien vers l’examen', async () => {
    const sens: (string | null)[] = [];
    server.use(
      http.get(`${env.API_URL}/signalements/`, ({ request }) => {
        sens.push(new URL(request.url).searchParams.get('sens'));
        return HttpResponse.json(page([signalement()]));
      }),
    );

    rendre();

    expect(
      await screen.findByText('À rattacher au site de Thiès'),
    ).toBeVisible();
    expect(screen.getByText(/De A\. F\./)).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Examen adulte n° 12' }),
    ).toHaveAttribute('href', '/exams/adult/12');
    expect(sens[0]).toBe('recus');
  });

  test('le destinataire marque un signalement reçu comme traité', async () => {
    let traite = false;
    server.use(
      http.get(`${env.API_URL}/signalements/`, () =>
        HttpResponse.json(
          page([signalement(traite ? { statut: 'traite' } : {})]),
        ),
      ),
      http.post(`${env.API_URL}/signalements/5/traiter/`, () => {
        traite = true;
        return HttpResponse.json(signalement({ statut: 'traite' }));
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre();
    const traiter = await screen.findByRole('button', {
      name: 'Marquer comme traité',
    });
    // Le bouton se répète d'une ligne à l'autre : il nomme son examen.
    expect(traiter).toHaveAccessibleDescription('Examen adulte n° 12');
    await user.click(traiter);

    await waitFor(() => expect(traite).toBe(true));
    // La liste est rechargée : le signalement clos n'offre plus d'action.
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Marquer comme traité' }),
      ).not.toBeInTheDocument(),
    );
    // « Traité » est aussi une option du filtre : le badge fait le second.
    expect(screen.getAllByText('Traité')).toHaveLength(2);
  });

  test("l'auteur peut annuler un signalement émis, pas le traiter", async () => {
    let annule = false;
    server.use(
      http.get(`${env.API_URL}/signalements/`, ({ request }) =>
        HttpResponse.json(
          new URL(request.url).searchParams.get('sens') === 'emis'
            ? page([signalement({ profil_destinataire: 'technicien' })])
            : page([]),
        ),
      ),
      http.post(`${env.API_URL}/signalements/5/annuler/`, () => {
        annule = true;
        return HttpResponse.json(signalement({ statut: 'annule' }));
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre();
    await user.click(screen.getByRole('button', { name: 'Émis' }));
    expect(screen.getByRole('button', { name: 'Émis' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(await screen.findByText(/À Technicien/)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Marquer comme traité' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(annule).toBe(true));
  });

  test('le filtre de statut est envoyé au serveur', async () => {
    const statuts: (string | null)[] = [];
    server.use(
      http.get(`${env.API_URL}/signalements/`, ({ request }) => {
        statuts.push(new URL(request.url).searchParams.get('statut'));
        return HttpResponse.json(page([]));
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre();
    expect(await screen.findByText('Aucun signalement reçu.')).toBeVisible();
    await user.selectOptions(screen.getByLabelText('Statut'), 'traite');

    await waitFor(() => expect(statuts).toContain('traite'));
  });

  test("un échec n'est pas présenté comme une liste vide", async () => {
    server.use(
      http.get(`${env.API_URL}/signalements/`, () =>
        HttpResponse.json({ detail: 'boom' }, { status: 500 }),
      ),
    );

    rendre();

    expect(
      await screen.findByText('Impossible de charger les signalements'),
    ).toBeVisible();
    expect(
      screen.queryByText('Aucun signalement reçu.'),
    ).not.toBeInTheDocument();
  });
});
