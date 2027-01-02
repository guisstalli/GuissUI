import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { server } from '@/testing/mocks/server';

// Suppress next-auth telemetry fetch that causes URLSearchParams errors in jsdom
vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

import { useAddPaiement } from '../add-paiement';
import { useAnnulerFacture } from '../annuler-facture';
import { useEmettreFacture } from '../emettre-facture';
import { useEnregistrerFacture } from '../enregistrer-facture';
import { useFacture } from '../get-facture';
import { useFactures } from '../get-factures';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

// ─── useFactures ──────────────────────────────────────────────────────────────

describe('useFactures', () => {
  test('returns the paginated factures list on success', async () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useFactures(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.results).toHaveLength(2);
    expect(result.current.data?.results[0].numero).toBe('FAC-2026-001');
  });

  test('starts in a loading state', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useFactures(), { wrapper });
    expect(result.current.isLoading).toBe(true);
  });

  test('returns an error when the API fails', async () => {
    server.use(
      http.get('http://localhost:8000/billing/factures/', () =>
        HttpResponse.error(),
      ),
    );
    const wrapper = createWrapper();
    const { result } = renderHook(() => useFactures(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  test('passes query params to the API', async () => {
    let capturedUrl = '';
    server.use(
      http.get('http://localhost:8000/billing/factures/', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        });
      }),
    );
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useFactures({ params: { statut: 'emise', limit: 5 } }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('statut=emise');
    expect(capturedUrl).toContain('limit=5');
  });
});

// ─── useFacture (single) ──────────────────────────────────────────────────────

describe('useFacture', () => {
  test('returns the facture detail for a given id', async () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useFacture(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.numero).toBe('FAC-2026-001');
    expect(result.current.data?.patient_nom).toBe('Dupont');
  });

  test('returns 404 error when facture is not found', async () => {
    const wrapper = createWrapper();
    // The billing handler returns 404 for unknown IDs
    const { result } = renderHook(() => useFacture(9999), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

// ─── useEnregistrerFacture ────────────────────────────────────────────────────

describe('useEnregistrerFacture', () => {
  const API = 'http://localhost:8000/billing/factures/';
  const creation = {
    site_id: 1,
    patient_nom: 'Dupont',
    patient_prenom: 'Alice',
    lignes: [{ prestation_id: 1, quantite: 1, prix_unitaire: '25000' }],
  };
  const paiement = {
    montant: '25000',
    mode: 'wave' as const,
    date_paiement: '2026-05-11',
    reference: '',
  };
  const rendre = () =>
    renderHook(() => useEnregistrerFacture(), { wrapper: createWrapper() })
      .result;
  /** Note chaque appel d'écriture, dans l'ordre. */
  const suivre = () => {
    const appels: string[] = [];
    server.events.removeAllListeners();
    server.events.on('request:start', ({ request }) => {
      if (request.method !== 'GET') {
        appels.push(`${request.method} ${new URL(request.url).pathname}`);
      }
    });
    return appels;
  };

  test('sans paiement : crée un brouillon, et rien d’autre', async () => {
    const appels = suivre();
    const result = rendre();
    result.current.mutate({ facture: { creation } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.etape).toBe('brouillon');
    expect(appels).toEqual(['POST /billing/factures/']);
  });

  test('avec paiement : crée, émet, puis encaisse', async () => {
    const appels = suivre();
    const result = rendre();
    result.current.mutate({ facture: { creation }, paiement });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.etape).toBe('encaissee');
    expect(appels).toEqual([
      'POST /billing/factures/',
      'POST /billing/factures/99/emettre/',
      'POST /billing/factures/99/paiements/',
    ]);
  });

  test('complète un brouillon existant au lieu d’en créer un second', async () => {
    let corps: unknown;
    server.use(
      http.patch(`${API}7/`, async ({ request }) => {
        corps = await request.json();
        return HttpResponse.json({ id: 7, numero: 'FAC-7', montant_paye: '0' });
      }),
    );
    const appels = suivre();
    const result = rendre();
    const changement = { lignes: creation.lignes, notes: '' };
    result.current.mutate({ facture: { brouillonId: 7, changement } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(corps).toEqual(changement);
    expect(appels).toEqual(['PATCH /billing/factures/7/']);
  });

  test('création refusée : erreur, et aucun paiement tenté', async () => {
    server.use(http.post(API, () => new HttpResponse(null, { status: 500 })));
    const appels = suivre();
    const result = rendre();
    result.current.mutate({ facture: { creation }, paiement });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(appels).toEqual(['POST /billing/factures/']);
  });

  const paiementPerdu = (montant_paye: string) =>
    server.use(
      http.post(
        `${API}:id/paiements/`,
        () => new HttpResponse(null, { status: 502 }),
      ),
      http.get(`${API}99/`, () =>
        HttpResponse.json({
          id: 99,
          numero: 'FAC-2026-099',
          statut: montant_paye === '0.00' ? 'emise' : 'payee',
          montant_paye,
        }),
      ),
    );

  test('paiement refusé : rend la facture émise, à reprendre', async () => {
    paiementPerdu('0.00');
    const result = rendre();
    result.current.mutate({ facture: { creation }, paiement });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({
      etape: 'interrompu',
      facture: { id: 99, statut: 'emise' },
    });
  });

  test('réponse perdue mais paiement enregistré : pas de seconde tentative', async () => {
    paiementPerdu('25000.00');
    const result = rendre();
    result.current.mutate({ facture: { creation }, paiement });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.etape).toBe('encaissee');
  });

  test.each([
    ['le paiement', 'paiements', 'a-verifier'],
    ["l'émission, avant tout paiement", 'emettre', 'interrompu'],
  ])(
    'réponse perdue pendant %s et relecture en échec',
    async (_, geste, etape) => {
      server.use(
        http.post(`${API}:id/${geste}/`, () => HttpResponse.error()),
        http.get(`${API}99/`, () => new HttpResponse(null, { status: 502 })),
      );
      const result = rendre();
      result.current.mutate({ facture: { creation }, paiement });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data?.etape).toBe(etape);
    },
  );
});

// ─── useEmettreFacture ────────────────────────────────────────────────────────

describe('useEmettreFacture', () => {
  test('calls the emettre endpoint and returns the updated facture', async () => {
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useEmettreFacture({ mutationConfig: { onSuccess } }),
      { wrapper },
    );

    result.current.mutate(1);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
    const updatedFacture = onSuccess.mock.calls[0][0];
    expect(updatedFacture.statut).toBe('emise');
  });

  test('calls the correct endpoint URL', async () => {
    let capturedUrl = '';
    server.use(
      http.post(
        'http://localhost:8000/billing/factures/:id/emettre/',
        ({ request }) => {
          capturedUrl = request.url;
          return HttpResponse.json({ id: 7, statut: 'emise' });
        },
      ),
    );
    const wrapper = createWrapper();
    const { result } = renderHook(() => useEmettreFacture(), { wrapper });

    result.current.mutate(7);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('/billing/factures/7/emettre/');
  });
});

// ─── useAnnulerFacture ────────────────────────────────────────────────────────

describe('useAnnulerFacture', () => {
  test('calls the annuler endpoint and returns statut "annulee"', async () => {
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useAnnulerFacture({ mutationConfig: { onSuccess } }),
      { wrapper },
    );

    result.current.mutate(1);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onSuccess.mock.calls[0][0].statut).toBe('annulee');
  });
});

// ─── useAddPaiement ───────────────────────────────────────────────────────────

describe('useAddPaiement', () => {
  test('posts the paiement to the correct facture endpoint', async () => {
    let capturedUrl = '';
    server.use(
      http.post(
        'http://localhost:8000/billing/factures/:id/paiements/',
        ({ request }) => {
          capturedUrl = request.url;
          return HttpResponse.json(
            {
              id: 50,
              montant: '25000.00',
              mode: 'especes',
              date_paiement: '2026-05-11',
            },
            { status: 201 },
          );
        },
      ),
    );

    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useAddPaiement({ mutationConfig: { onSuccess } }),
      { wrapper },
    );

    result.current.mutate({
      factureId: 1,
      data: {
        montant: '25000.00',
        mode: 'especes',
        date_paiement: '2026-05-11',
      },
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('/billing/factures/1/paiements/');
    expect(onSuccess).toHaveBeenCalledOnce();
  });
});
