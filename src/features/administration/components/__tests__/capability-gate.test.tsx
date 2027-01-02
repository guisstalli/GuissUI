import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import {
  administrationHandlers,
  mockMyCapabilitiesEmpty,
  mockMyCapabilitiesSuperuser,
} from '@/testing/mocks/handlers/administration';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { CapabilityGate } from '../capability-gate';

const etat = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '1', name: 'A', email: 'a@exemple.sn', role: etat.role },
  }),
}));

// =============================================================================
// Helpers
// =============================================================================

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function renderGate(capability: string, child = <p>Contenu protégé</p>) {
  return rtlRender(
    <QueryClientProvider client={createQueryClient()}>
      <CapabilityGate capability={capability}>{child}</CapabilityGate>
    </QueryClientProvider>,
  );
}

// =============================================================================
// Tests
// =============================================================================

describe('CapabilityGate', () => {
  afterEach(() => {
    etat.role = 'DOCTEUR';
  });

  test('shows children when user has the required capability', async () => {
    server.use(...administrationHandlers);

    renderGate('ai.chat.access');

    await screen.findByText('Contenu protégé');
    expect(screen.getByText('Contenu protégé')).toBeInTheDocument();
  });

  test.each([
    [
      'DOCTEUR',
      'Retour au tableau de bord',
      '/tableau-de-bord',
      'votre administrateur',
    ],
    [
      'ADMIN',
      "Retour à la vue d'ensemble",
      '/administration',
      'au super-utilisateur',
    ],
  ])(
    'refus (%s) : nomme le droit, dit à qui le demander, ramène à son accueil',
    async (role, retour, accueil, aide) => {
      etat.role = role;
      server.use(
        http.get(`${env.API_URL}/users/me/capabilities/`, () =>
          HttpResponse.json(mockMyCapabilitiesEmpty),
        ),
      );

      renderGate('logs.reads.view');

      const refus = await screen.findByRole('alert');
      expect(refus).toHaveTextContent("Vous n'avez pas accès à cette page");
      expect(refus).toHaveTextContent(
        'Il vous manque le droit « Lire le journal des lectures ».',
      );
      expect(refus).toHaveTextContent(aide);
      expect(screen.getByRole('link', { name: retour })).toHaveAttribute(
        'href',
        accueil,
      );
      expect(screen.queryByText('Contenu protégé')).not.toBeInTheDocument();
    },
  );

  test("un droit inconnu de l'écran n'affiche jamais son code", async () => {
    server.use(
      http.get(`${env.API_URL}/users/me/capabilities/`, () =>
        HttpResponse.json(mockMyCapabilitiesEmpty),
      ),
    );

    renderGate('code.inconnu');

    const refus = await screen.findByRole('alert');
    expect(refus).not.toHaveTextContent('code.inconnu');
    expect(refus).not.toHaveTextContent('Il vous manque');
  });

  test("une panne n'est pas un refus : on peut réessayer", async () => {
    server.use(
      http.get(`${env.API_URL}/users/me/capabilities/`, () =>
        HttpResponse.error(),
      ),
    );

    renderGate('ai.chat.access');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Impossible de vérifier vos droitsLe serveur ne répond pas. Ce n'est pas un refus.",
    );
    const reessayer = screen.getByRole('button', { name: 'Réessayer' });
    await userEvent.click(reessayer);
    expect(
      await screen.findByText('Nouvel essai lancé (1)'),
    ).toBeInTheDocument();

    server.use(...administrationHandlers);
    await userEvent.click(reessayer);
    expect(await screen.findByText('Contenu protégé')).toBeInTheDocument();
  });

  test('superuser sees children regardless of capability list being empty', async () => {
    server.use(
      http.get(`${env.API_URL}/users/me/capabilities/`, () =>
        HttpResponse.json(mockMyCapabilitiesSuperuser),
      ),
    );

    renderGate('some.unknown.capability');

    await screen.findByText('Contenu protégé');
    expect(screen.getByText('Contenu protégé')).toBeInTheDocument();
  });

  test('vérification en cours : ni contenu, ni refus', () => {
    // Use a handler that never resolves so we capture the loading state.
    server.use(
      http.get(
        `${env.API_URL}/users/me/capabilities/`,
        () => new Promise(() => undefined),
      ),
    );

    renderGate('ai.chat.access');

    expect(screen.queryByText('Contenu protégé')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vérification de vos droits…',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
