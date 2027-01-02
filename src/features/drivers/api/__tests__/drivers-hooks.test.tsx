/**
 * Tests d'intégration — hooks API drivers
 *
 * Couvre :
 * - useDriver  : récupération d'un conducteur par id, 404
 * - useCreateDriver : création avec phone_number optionnel
 * - getDossierConducteur : actif, archivé, aucun, panne
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { driversHandlers } from '@/testing/mocks/handlers/drivers';
import { server } from '@/testing/mocks/server';

vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

import { useCreateDriver } from '../create-driver';
import { getDossierConducteur } from '../get-dossier-conducteur';
import { useDriver } from '../get-driver';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

// ─── useDriver (single) ───────────────────────────────────────────────────────

describe('useDriver', () => {
  test("retourne le détail d'un conducteur par son id", async () => {
    server.use(...driversHandlers);
    const wrapper = createWrapper();
    const { result } = renderHook(() => useDriver(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.numero_permis).toBe('SN-00001');
    expect(result.current.data?.patient.full_name).toBe('Oumar Ndiaye');
  });

  test('retourne une erreur 404 pour un id inconnu', async () => {
    server.use(...driversHandlers);
    const wrapper = createWrapper();
    const { result } = renderHook(() => useDriver(9999), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  test('le conducteur 2 a at_risk=true', async () => {
    server.use(...driversHandlers);
    const wrapper = createWrapper();
    const { result } = renderHook(() => useDriver(2), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.patient.at_risk).toBe(true);
  });
});

// ─── useCreateDriver ──────────────────────────────────────────────────────────

describe('useCreateDriver', () => {
  const validDriverPayload = {
    patient: {
      name: 'Ibrahima',
      last_name: 'Fall',
      date_de_naissance: '1985-06-10',
      sex: 'H' as const,
      phone_number: '',
    },
    numero_permis: 'SN-99999',
    type_permis: 'Leger' as const,
    date_delivrance_permis: '2010-01-01',
    date_peremption_permis: '2030-01-01',
    transporteur_professionnel: false,
    service: 'Prive' as const,
    annees_experience: 10,
    type_vehicule_conduit: 'Leger' as const,
    type_instruction_suivie: 'Française' as const,
    niveau_instruction: 'Secondaire' as const,
    prise_en_charge: null,
    zone_de_residence: 'Dakar' as const,
  };

  test('crée un conducteur et appelle onSuccess', async () => {
    server.use(...driversHandlers);
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useCreateDriver({ mutationConfig: { onSuccess } }),
      { wrapper },
    );

    result.current.mutate(validDriverPayload);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onSuccess.mock.calls[0][0].numero_permis).toBe('SN-99999');
  });

  test('crée un conducteur sans phone_number (champ optionnel)', async () => {
    server.use(...driversHandlers);
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useCreateDriver({ mutationConfig: { onSuccess } }),
      { wrapper },
    );

    result.current.mutate({
      ...validDriverPayload,
      patient: {
        ...validDriverPayload.patient,
        phone_number: '', // chaîne vide → règle métier : optionnel
      },
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  test('appelle POST /conducteurs/create/', async () => {
    server.use(...driversHandlers);
    let capturedUrl = '';
    server.use(
      http.post(
        'http://localhost:8000/conducteurs/create/',
        async ({ request }) => {
          capturedUrl = request.url;
          return HttpResponse.json(
            {
              id: 50,
              patient: {
                id: 50,
                numero_identifiant: 'PAT-NEW',
                full_name: 'Ibrahima Fall',
                date_de_naissance: '1985-06-10',
                sex: 'H',
                phone_number: null,
                at_risk: false,
                is_adult: true,
              },
              numero_permis: 'SN-99999',
              type_permis: 'Leger',
              autre_type_permis: null,
              date_delivrance_permis: '2010-01-01',
              date_peremption_permis: '2030-01-01',
              transporteur_professionnel: false,
              service: 'Prive',
              annees_experience: 10,
              type_vehicule_conduit: 'Leger',
              type_instruction_suivie: 'Française',
              niveau_instruction: 'Secondaire',
              prise_en_charge: null,
              zone_de_residence: 'Dakar',
              image: null,
              created: new Date().toISOString(),
              modified: new Date().toISOString(),
              is_deleted: false,
              deleted_at: null,
            },
            { status: 201 },
          );
        },
      ),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useCreateDriver(), { wrapper });

    result.current.mutate(validDriverPayload);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('/conducteurs/create/');
  });

  test("entre en état error quand l'API retourne 500", async () => {
    server.use(
      http.post(
        'http://localhost:8000/conducteurs/create/',
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useCreateDriver(), { wrapper });

    result.current.mutate(validDriverPayload);

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

// ─── Dossier conducteur d'un patient ─────────────────────────────────────────

describe("dossier conducteur d'un patient", () => {
  const patient = {
    id: 2,
    numero_identifiant: 'PAT-2026-002',
    has_driver: true,
  };
  const liste = (driver_id: number | null) =>
    http.get('http://localhost:8000/depistage/patients/', () =>
      HttpResponse.json({
        count: 2,
        next: null,
        previous: null,
        // La recherche peut rendre un autre patient : seul l'id fait foi.
        results: [
          { id: 9, driver_id: 77 },
          { id: 2, driver_id },
        ],
      }),
    );

  test('actif : rend la fiche du conducteur', async () => {
    server.use(...driversHandlers, liste(1));
    await expect(getDossierConducteur(patient)).resolves.toMatchObject({
      etat: 'actif',
      driver: { numero_permis: 'SN-00001' },
    });
  });

  test('archivé : le 404 dit que le statut a été retiré', async () => {
    server.use(...driversHandlers, liste(555));
    await expect(getDossierConducteur(patient)).resolves.toEqual({
      etat: 'archive',
      driverId: 555,
    });
  });

  test('aucun dossier', async () => {
    server.use(...driversHandlers, liste(null));
    await expect(getDossierConducteur(patient)).resolves.toEqual({
      etat: 'aucun',
    });
  });

  test("une panne n'est pas prise pour un statut retiré", async () => {
    server.use(
      liste(1),
      http.get(
        'http://localhost:8000/conducteurs/1/',
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await expect(getDossierConducteur(patient)).rejects.toBeTruthy();
  });
});
