import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

import { ReadLogViewer } from '../read-log-viewer';

const ligne = (surcharge: Record<string, unknown> = {}) => ({
  id: 1,
  created_at: '2026-12-14T09:30:00Z',
  user_id: 7,
  user_email: 'medecin@guiss.sn',
  role: 'DOCTEUR',
  object_type: 'examen_adult',
  object_id: 1042,
  patient_id: 5,
  patient_nom: 'Diop',
  patient_prenom: 'Awa',
  ...surcharge,
});

const page = (results: unknown[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

function utilisateurs() {
  return http.get(`${env.API_URL}/users/`, () =>
    HttpResponse.json({
      count: 1,
      results: [{ id: 7, email: 'medecin@guiss.sn', role: 'DOCTEUR' }],
    }),
  );
}

function rendre() {
  return rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ReadLogViewer />
    </QueryClientProvider>,
  );
}

describe('Journal des lectures', () => {
  test('montre qui a lu quoi, avec le rôle du lecteur et le patient', async () => {
    server.use(
      utilisateurs(),
      http.get(`${env.API_URL}/logs/reads/`, () =>
        HttpResponse.json(page([ligne()], 1)),
      ),
    );

    rendre();

    // « Examen adulte » est aussi une option du filtre : on attend la ligne.
    expect(await screen.findByText('n° 1042')).toBeVisible();
    expect(screen.getAllByText('Examen adulte').length).toBeGreaterThan(1);
    expect(screen.getByText('DOCTEUR')).toBeVisible();
    expect(screen.getByText('Awa Diop')).toBeVisible();
    expect(screen.getByText(/1 lecture au total/)).toBeVisible();
  });

  test('un compte supprimé reste lisible', async () => {
    server.use(
      utilisateurs(),
      http.get(`${env.API_URL}/logs/reads/`, () =>
        HttpResponse.json(
          page([ligne({ user_id: null, user_email: '', patient_nom: null })]),
        ),
      ),
    );

    rendre();

    expect(await screen.findByText('Compte supprimé')).toBeVisible();
  });

  test('les filtres sont envoyés au serveur, la période sur toute la journée', async () => {
    const requetes: URL[] = [];
    server.use(
      utilisateurs(),
      http.get(`${env.API_URL}/logs/reads/`, ({ request }) => {
        requetes.push(new URL(request.url));
        return HttpResponse.json(page([ligne()]));
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre();
    await screen.findByText('n° 1042');
    await screen.findByRole('option', { name: 'medecin@guiss.sn' });

    await user.selectOptions(screen.getByLabelText('Utilisateur'), '7');
    await user.selectOptions(
      screen.getByLabelText("Type d'objet"),
      'examen_adult',
    );
    await user.type(screen.getByLabelText('Objet n°'), '1042');
    await user.type(screen.getByLabelText('Du'), '2026-12-01');
    await user.type(screen.getByLabelText('Au'), '2026-12-14');

    // On attend la dernière requête (celle qui porte tous les filtres).
    await waitFor(() =>
      expect(requetes[requetes.length - 1].searchParams.get('date_to')).toBe(
        '2026-12-14T23:59:59',
      ),
    );
    const derniere = requetes[requetes.length - 1].searchParams;
    expect(derniere.get('user_id')).toBe('7');
    expect(derniere.get('object_type')).toBe('examen_adult');
    expect(derniere.get('object_id')).toBe('1042');
    expect(derniere.get('date_from')).toBe('2026-12-01T00:00:00');
  });

  test("l'objet n° n'est saisissable qu'avec un type", async () => {
    server.use(
      utilisateurs(),
      http.get(`${env.API_URL}/logs/reads/`, () =>
        HttpResponse.json(page([ligne()])),
      ),
    );

    rendre();
    await screen.findByText('n° 1042');

    expect(screen.getByLabelText('Objet n°')).toBeDisabled();
  });

  test("un échec n'est pas présenté comme un journal vide", async () => {
    server.use(
      utilisateurs(),
      http.get(`${env.API_URL}/logs/reads/`, () =>
        HttpResponse.json({ detail: 'boom' }, { status: 500 }),
      ),
    );

    rendre();

    expect(
      await screen.findByText('Impossible de charger le journal'),
    ).toBeVisible();
    expect(
      screen.queryByText('Aucune lecture enregistrée.'),
    ).not.toBeInTheDocument();
  });
});
