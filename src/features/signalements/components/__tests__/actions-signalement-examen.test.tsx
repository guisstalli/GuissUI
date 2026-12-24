import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, waitFor } from '@/testing/test-utils';

import { ActionsSignalementExamen } from '../actions-signalement-examen';

const signalement = (surcharge: Record<string, unknown> = {}) => ({
  id: 5,
  type_examen: 'adulte',
  examen_id: 12,
  constat: '',
  profil_destinataire: 'medecin',
  destinataire: null,
  message: 'À voir',
  auteur: null,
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

function serveur({
  capacites,
  recus = [],
  emis = [],
}: {
  capacites: string[];
  recus?: unknown[];
  emis?: unknown[];
}) {
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities: capacites, is_superuser: false }),
    ),
    http.get(`${env.API_URL}/signalements/`, ({ request }) =>
      HttpResponse.json(
        page(
          new URL(request.url).searchParams.get('sens') === 'emis'
            ? emis
            : recus,
        ),
      ),
    ),
  );
}

function rendre(typeExamen: 'adulte' | 'enfant' = 'adulte', examenId = 12) {
  return rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ActionsSignalementExamen typeExamen={typeExamen} examenId={examenId} />
    </QueryClientProvider>,
  );
}

describe('Signalement depuis la fiche d’examen', () => {
  test('le badge « Signalé le » apparaît pour un signalement ouvert de CET examen', async () => {
    serveur({
      capacites: [],
      recus: [signalement(), signalement({ id: 6, examen_id: 99 })],
    });

    rendre();

    const libelle = await screen.findByText(/Signalé le/);
    expect(libelle.parentElement).toHaveTextContent('Signalé le 15/12/2026');
  });

  test("un signalement d'un examen enfant de même numéro ne s'affiche pas sur l'examen adulte", async () => {
    serveur({
      capacites: [],
      recus: [signalement({ type_examen: 'enfant' })],
    });

    rendre('adulte');

    await waitFor(() =>
      expect(screen.queryByText(/Signalé le/)).not.toBeInTheDocument(),
    );
  });

  test('le bouton suit la capacité quality.signal', async () => {
    serveur({ capacites: ['quality.signal'] });
    const { unmount } = rendre();
    expect(
      await screen.findByRole('button', { name: /Signaler à…/ }),
    ).toBeVisible();
    unmount();

    serveur({ capacites: ['exams.read'] });
    rendre();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Signaler à…/ }),
      ).not.toBeInTheDocument(),
    );
  });

  test("rien n'est proposé tant que l'examen n'est pas enregistré", async () => {
    serveur({ capacites: ['quality.signal'] });

    const { container } = rendre('adulte', 0);

    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
