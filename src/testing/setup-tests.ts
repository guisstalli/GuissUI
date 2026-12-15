import '@testing-library/jest-dom/vitest';

import { initializeDb, resetDb } from '@/testing/mocks/db';
import { server } from '@/testing/mocks/server';

vi.mock('zustand');

// Neutralize next-auth's client session lookup in jsdom. Without this, the
// api-client's getAccessToken() → getSession() triggers next-auth's internal
// logger, which calls fetch() with a URLSearchParams body that the undici
// Request constructor rejects — producing noisy unhandled rejections in tests.
vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

// Polyfills requis par les composants Radix UI (Select, Switch) dans jsdom
if (typeof window !== 'undefined') {
  // Radix UI Select requires hasPointerCapture / releasePointerCapture
  if (!window.Element.prototype.hasPointerCapture) {
    window.Element.prototype.hasPointerCapture = () => false;
  }
  if (!window.Element.prototype.setPointerCapture) {
    window.Element.prototype.setPointerCapture = () => undefined;
  }
  if (!window.Element.prototype.releasePointerCapture) {
    window.Element.prototype.releasePointerCapture = () => undefined;
  }
  // scrollIntoView n'est pas implémenté dans jsdom
  if (!window.Element.prototype.scrollIntoView) {
    window.Element.prototype.scrollIntoView = () => undefined;
  }
}

/**
 * jsdom fournit son propre AbortController, dont le signal passe `instanceof` mais
 * que le fetch natif de Node (undici) refuse depuis Node 26 : « Expected signal to be an instance of AbortSignal ».
 * Tout appel `fetch(..., { signal })` échouait donc en test — le chat en
 * streaming, qui passe un signal pour le bouton « Arrêter », retombait en
 * silence sur le chat synchrone. Le signal jsdom est donc retiré de la requête
 * et son annulation est reproduite par une course : la promesse rejette avec
 * une AbortError, comme en production.
 * À poser APRÈS `server.listen` : MSW remplace `fetch` et valide la requête.
 */
function relayerSignauxJsdom(): void {
  const fetchCourant = globalThis.fetch.bind(globalThis);

  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const signal = init?.signal;
    if (!signal) return fetchCourant(input, init);
    const sansSignal = { ...init, signal: undefined };
    const abandon = new Promise<never>((_, rejeter) => {
      const annuler = () =>
        rejeter(new DOMException('The operation was aborted.', 'AbortError'));
      if (signal.aborted) annuler();
      else signal.addEventListener('abort', annuler, { once: true });
    });
    return Promise.race([fetchCourant(input, sansSignal), abandon]);
  }) as typeof fetch;
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  relayerSignauxJsdom();
  vi.mock('next/navigation', async () => {
    const actual = await vi.importActual('next/navigation');
    return {
      ...actual,
      useRouter: () => {
        return {
          push: vi.fn(),
          replace: vi.fn(),
        };
      },
      usePathname: () => '/app',
      useSearchParams: () => ({
        get: vi.fn(),
      }),
    };
  });
});
afterAll(() => server.close());
beforeEach(() => {
  const ResizeObserverMock = vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));

  vi.stubGlobal('ResizeObserver', ResizeObserverMock);

  window.btoa = (str: string) => Buffer.from(str, 'binary').toString('base64');
  window.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');

  initializeDb();
});
afterEach(() => {
  server.resetHandlers();
  resetDb();
});
