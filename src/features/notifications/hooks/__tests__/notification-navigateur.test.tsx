import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { useSession } from 'next-auth/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { CLE_MES_CAPACITES } from '@/lib/capabilities';
import { server } from '@/testing/mocks/server';
import { act, rtlRender, waitFor } from '@/testing/test-utils';

import { NotificationSocketProvider } from '../use-notification-socket';

vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  useSession: vi.fn(),
}));

class SocketFactice {
  static derniere: SocketFactice | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
  constructor() {
    SocketFactice.derniere = this;
  }
}

const NotificationFactice = Object.assign(
  vi.fn(() => ({ close: vi.fn() })),
  { permission: 'granted' },
);

beforeEach(() => {
  useNotifications.setState({ notifications: [] });
  vi.mocked(useSession).mockReturnValue({
    data: { accessToken: 'jeton-de-test' },
    status: 'authenticated',
    update: vi.fn(),
  } as unknown as ReturnType<typeof useSession>);
  vi.stubGlobal('WebSocket', SocketFactice);
  vi.stubGlobal('Notification', NotificationFactice);
  server.use(
    http.post(`${env.API_URL}/notifications/ws-ticket/`, () =>
      HttpResponse.json({ ticket: 'billet' }),
    ),
  );
});

afterEach(() => {
  SocketFactice.derniere = null;
  NotificationFactice.mockClear();
  vi.unstubAllGlobals();
});

// Le système affiche cette notification sur un écran verrouillé : elle ne doit
// contenir ni nom de patient, ni rien de ce que le serveur a envoyé.
test('la notification du navigateur ne montre ni le titre ni le message reçus', async () => {
  rtlRender(
    <QueryClientProvider client={new QueryClient()}>
      <NotificationSocketProvider />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(SocketFactice.derniere?.onmessage).toBeTruthy());

  act(() => {
    SocketFactice.derniere?.onmessage?.({
      data: JSON.stringify({
        id: 12,
        title: 'Rendez-vous de Awa Exemple annulé',
        message: 'Awa Exemple, 77 000 00 01',
        category: 'appointment',
        is_read: false,
        created_at: '2026-12-23T09:00:00Z',
      }),
    });
  });

  expect(NotificationFactice).toHaveBeenCalledTimes(1);
  const [titre, options] = NotificationFactice.mock.calls[0] as unknown as [
    string,
    NotificationOptions,
  ];
  expect(titre).toBe('Nouvelle notification Guiss.');
  expect(options.body).toBe('Ouvrez l’application pour la lire.');
  expect(JSON.stringify([titre, options])).not.toMatch(/Awa|77 000|annulé/);
});

test('« vos droits ont changé » relit les droits, sans bulle vide', async () => {
  const client = new QueryClient();
  client.setQueryData(CLE_MES_CAPACITES, {
    capabilities: [],
    is_superuser: false,
  });
  rtlRender(
    <QueryClientProvider client={client}>
      <NotificationSocketProvider />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(SocketFactice.derniere?.onmessage).toBeTruthy());

  act(() => {
    SocketFactice.derniere?.onmessage?.({
      data: JSON.stringify({ type: 'permissions_changed' }),
    });
  });

  expect(client.getQueryState(CLE_MES_CAPACITES)?.isInvalidated).toBe(true);
  expect(NotificationFactice).not.toHaveBeenCalled();
  expect(useNotifications.getState().notifications).toEqual([]);
});
