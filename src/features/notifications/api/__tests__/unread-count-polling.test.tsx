import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { useNotificationSocket } from '../../hooks/use-notification-socket';
import { useSocketStatusStore } from '../../stores/socket-status-store';
import { useUnreadCount } from '../get-unread-count';

vi.mock('next-auth/react', () => ({
  getSession: vi.fn().mockResolvedValue(null),
  signOut: vi.fn().mockResolvedValue(undefined),
  useSession: () => ({
    data: { accessToken: 'jeton' },
    status: 'authenticated',
  }),
}));

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: (() => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }
  close() {}
}

let appels = 0;

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const avancer = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  appels = 0;
  FakeWebSocket.instances = [];
  useSocketStatusStore.setState({ isConnected: false });
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', FakeWebSocket);
  server.use(
    http.get(`${env.API_URL}/notifications/unread-count/`, () => {
      appels += 1;
      return HttpResponse.json({ count: 2 });
    }),
    http.post(`${env.API_URL}/notifications/ws-ticket/`, () =>
      HttpResponse.json({ ticket: 't' }),
    ),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('sondage du compteur de non-lues', () => {
  test('toutes les 30 s tant que la socket n’est pas connectée', async () => {
    renderHook(() => useUnreadCount(), { wrapper });
    await avancer(100);
    expect(appels).toBe(1);

    await avancer(30_000);
    expect(appels).toBe(2);
  });

  test('toutes les 5 min socket connectée, puis 30 s après coupure', async () => {
    renderHook(
      () => {
        useNotificationSocket();
        useUnreadCount();
      },
      { wrapper },
    );
    await avancer(100);
    const socket = FakeWebSocket.instances[0];
    await act(async () => socket.onopen?.());
    await avancer(100);
    const apresConnexion = appels;

    await avancer(4 * 60_000);
    expect(appels).toBe(apresConnexion);
    await avancer(60_000);
    expect(appels).toBe(apresConnexion + 1);

    // 4001 : pas de reconnexion, la socket reste coupée.
    await act(async () => socket.onclose?.({ code: 4001 }));
    await avancer(30_000);
    expect(appels).toBe(apresConnexion + 2);
  });
});
