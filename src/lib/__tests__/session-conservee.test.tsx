import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { SessionProvider } from 'next-auth/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '@/testing/mocks/server';

import { InternalAppGuard } from '../internal-app-guard';
import { SessionConservee } from '../session-conservee';

vi.mock('next/navigation', () => ({
  usePathname: () => '/patients',
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('@/config/delais', async () => {
  const actual =
    await vi.importActual<typeof import('@/config/delais')>('@/config/delais');
  return { ...actual, DELAIS: { ...actual.DELAIS, REPRISE_SESSION_MS: 20 } };
});

/**
 * Avec le VRAI SessionProvider : c'est lui qui, au retour sur l'onglet, annonce
 * « non connecté » quand le serveur ne répond pas.
 */
const connecte = () =>
  HttpResponse.json({
    user: { id: '1', role: 'STAFF' },
    accessToken: 'a',
    expires: '2099-01-01',
  });
let repondre: () => Response = connecte;
const appels = vi.fn();
let decalage = 0;

beforeEach(() => {
  repondre = connecte;
  // Journal de NextAuth : sans `sendBeacon`, il passe par un `fetch` que jsdom
  // ne sait pas construire.
  Object.defineProperty(navigator, 'sendBeacon', {
    configurable: true,
    value: () => true,
  });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

async function saisirPuisRevenirSurOnglet(reponse: () => Response) {
  server.use(
    http.get('*/api/auth/session', () => {
      appels();
      return repondre();
    }),
  );
  render(
    <SessionProvider>
      <SessionConservee>
        <InternalAppGuard>
          <input aria-label="Nom" />
        </InternalAppGuard>
      </SessionConservee>
    </SessionProvider>,
  );
  await userEvent.type(await screen.findByLabelText('Nom'), 'Awa');

  repondre = reponse;
  appels.mockClear();
  // NextAuth ignore une relecture dans la même seconde que la précédente.
  const maintenant = Date.now;
  decalage += 5000;
  vi.spyOn(Date, 'now').mockImplementation(() => maintenant() + decalage);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await waitFor(() => expect(appels).toHaveBeenCalled());
  await act(() => new Promise((suite) => setTimeout(suite, 100)));
}

describe('SessionConservee', () => {
  it('garde la saisie pendant la coupure, puis retrouve la session', async () => {
    await saisirPuisRevenirSurOnglet(() => HttpResponse.error());
    expect(screen.getByLabelText('Nom')).toHaveValue('Awa');

    repondre = connecte;
    // La session revient : les vérifications s'arrêtent d'elles-mêmes.
    await waitFor(
      async () => {
        appels.mockClear();
        await new Promise((suite) => setTimeout(suite, 80));
        expect(appels).not.toHaveBeenCalled();
      },
      { timeout: 3000 },
    );
    expect(screen.getByLabelText('Nom')).toHaveValue('Awa');
  });

  it('ferme la page quand la fin de session est confirmée', async () => {
    await saisirPuisRevenirSurOnglet(() => HttpResponse.json({}));
    expect(
      await screen.findByText(/Redirection vers la connexion/),
    ).toBeVisible();
    expect(screen.queryByLabelText('Nom')).not.toBeInTheDocument();
  });
});
