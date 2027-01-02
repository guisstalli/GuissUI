import { HttpResponse, http } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import PropositionsIaPage from '../page';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
  }: {
    children: React.ReactNode;
    title: string;
  }) => (
    <>
      <h1>{title}</h1>
      {children}
    </>
  ),
}));

const ADRESSE = `${env.API_URL}/ai-reports/insights/proposals/`;

const proposition = (id: number, plus: Record<string, unknown> = {}) => ({
  id,
  operation: 'add',
  status: 'pending',
  proposed_text: `Texte ${id}`,
  rationale: `Raison ${id}`,
  source_experience_ids: [41],
  target_id: null,
  target_text: null,
  target_stale: false,
  reviewed_at: null,
  reviewed_by_email: null,
  review_reason: '',
  applied_insight_id: null,
  retracted_at: null,
  retracted_by_email: null,
  is_retracted: false,
  created_at: '2026-10-26T09:00:00Z',
  updated_at: '2026-10-26T09:00:00Z',
  ...plus,
});

function servir(
  results: unknown[],
  capabilities: string[] = ['analytics.admin'],
) {
  const envois: { adresse: string; corps: unknown }[] = [];
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
    http.get(ADRESSE, () =>
      HttpResponse.json({
        count: results.length,
        next: null,
        previous: null,
        results,
      }),
    ),
    http.post(`${ADRESSE}:id/:decision/`, async ({ request, params }) => {
      envois.push({
        adresse: `${String(params.id)}/${String(params.decision)}`,
        corps: await request.json(),
      });
      return HttpResponse.json(proposition(1));
    }),
  );
  return envois;
}

const ouvrir = () =>
  rtlRender(
    <QueryWrapper>
      <PropositionsIaPage />
    </QueryWrapper>,
  );
const bouton = (name: string | RegExp) => screen.getByRole('button', { name });

describe("Propositions de l'assistant", () => {
  test('s’ouvre sur les propositions en attente, comptées par état', async () => {
    servir([
      proposition(1, {
        operation: 'edit',
        target_text: 'Règle en place',
      }),
      proposition(2, { status: 'applied' }),
      proposition(3, { status: 'quarantined', review_reason: 'À revoir' }),
      proposition(4, { status: 'stale' }),
    ]);
    ouvrir();

    expect(
      await screen.findByRole('button', { name: /^1 En attente/ }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(bouton(/^0 Rejetées/)).toBeInTheDocument();

    const carte = screen.getByRole('article', {
      name: 'Reformuler une règle',
    });
    expect(carte).toHaveTextContent('Règle en place');
    expect(carte).toHaveTextContent('Texte 1');
    expect(carte).toHaveTextContent('Pourquoi : Raison 1');
    expect(screen.getAllByRole('article')).toHaveLength(1);

    await userEvent.click(bouton(/^1 Mises de côté/));
    expect(screen.getByText('Motif : À revoir')).toBeInTheDocument();
  });

  test('état vide : « Tout afficher » montre aussi les caduques', async () => {
    servir([proposition(4, { status: 'stale' })]);
    ouvrir();

    expect(
      await screen.findByText('Aucune proposition dans cet état.'),
    ).toBeInTheDocument();
    await userEvent.click(bouton('Tout afficher'));
    expect(screen.getByText('Caduque')).toBeInTheDocument();
  });

  test('appliquer part sans motif', async () => {
    const envois = servir([proposition(1)]);
    ouvrir();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Appliquer' }),
    );
    await waitFor(() =>
      expect(envois).toEqual([{ adresse: '1/apply', corps: {} }]),
    );
  });

  test.each([
    ['Rejeter', 'reject', /Elle ne sera plus proposée/],
    ['Mettre de côté', 'quarantine', /Pourquoi la mettre de côté/],
  ])('%s : le motif s’écrit dans la carte', async (nom, decision, question) => {
    const envois = servir([proposition(1)]);
    ouvrir();

    await userEvent.click(await screen.findByRole('button', { name: nom }));
    const champ = screen.getByLabelText(question);
    await userEvent.click(bouton(nom));
    expect(screen.getByRole('alert')).toHaveTextContent('Écrivez le motif.');
    expect(envois).toHaveLength(0);

    await userEvent.type(champ, 'Non');
    await userEvent.click(bouton(nom));
    await waitFor(() =>
      expect(envois).toEqual([
        { adresse: `1/${decision}`, corps: { reason: 'Non' } },
      ]),
    );
  });

  test('règle visée déjà changée : on prévient, sans bouton Appliquer', async () => {
    servir([
      proposition(1, {
        operation: 'remove',
        target_text: 'Règle en place',
        target_stale: true,
      }),
    ]);
    ouvrir();

    expect(
      await screen.findByText(/ne peut plus être appliquée/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Appliquer' }),
    ).not.toBeInTheDocument();
  });

  test('un refus du serveur reste sur la carte', async () => {
    servir([proposition(1)]);
    server.use(
      http.post(`${ADRESSE}1/apply/`, () =>
        HttpResponse.json(
          { message: 'Une règle identique existe déjà.' },
          { status: 409 },
        ),
      ),
    );
    ouvrir();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Appliquer' }),
    );

    expect(
      await within(screen.getByRole('article')).findByRole('alert'),
    ).toHaveTextContent('Une règle identique existe déjà.');
  });

  test('une leçon appliquée se retire, une seule fois', async () => {
    const envois = servir([
      proposition(1, { status: 'applied' }),
      proposition(2, { status: 'applied', is_retracted: true }),
    ]);
    ouvrir();
    await userEvent.click(
      await screen.findByRole('button', { name: /^2 Appliquées/ }),
    );

    expect(screen.getByText('Appliquée, puis retirée')).toBeInTheDocument();
    await userEvent.click(bouton('Retirer la leçon'));
    await waitFor(() =>
      expect(envois).toEqual([{ adresse: '1/retract', corps: {} }]),
    );
  });

  test('fermé par le serveur : ni erreur ni zéro', async () => {
    servir([]);
    server.use(
      http.get(ADRESSE, () =>
        HttpResponse.json({ detail: 'Fermé' }, { status: 403 }),
      ),
    );
    ouvrir();

    expect(
      await screen.findByText(/ne sont pas ouvertes sur cette installation/),
    ).toBeInTheDocument();
    expect(screen.queryByText('En attente')).not.toBeInTheDocument();
  });

  test('en panne : les compteurs sont indisponibles, pas à zéro', async () => {
    servir([]);
    server.use(
      http.get(ADRESSE, () => new HttpResponse(null, { status: 500 })),
    );
    ouvrir();

    expect(
      await screen.findByText(/Impossible de charger les propositions/),
    ).toBeInTheDocument();
    expect(screen.getAllByText('indisponible')).toHaveLength(4);
  });

  test('sans le droit d’administration, rien ne se charge', async () => {
    servir([proposition(1)], ['patients.read']);
    ouvrir();

    await waitFor(() =>
      expect(screen.queryByText(/Leçons proposées/)).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
