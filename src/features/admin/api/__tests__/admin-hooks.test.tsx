import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { adminHandlers } from '@/testing/mocks/handlers/admin';
import { server } from '@/testing/mocks/server';

import { useCreateUser } from '../create-user';
import { useUsers } from '../get-users';
import { useToggleActive } from '../toggle-active';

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

// Activate the admin handlers before each test because setup-tests.ts calls
// server.resetHandlers() in afterEach, which would remove them after the first test.
beforeEach(() => {
  server.use(...adminHandlers);
});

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

// ─── useUsers ─────────────────────────────────────────────────────────────────

describe('useUsers', () => {
  test('returns the paginated user list on success', async () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useUsers(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.results).toHaveLength(3);
    expect(result.current.data?.count).toBe(3);
  });

  test('starts in a loading state', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useUsers(), { wrapper });
    expect(result.current.isLoading).toBe(true);
  });

  test('charge toutes les pages : les comptes au-delà de cent sont cherchés aussi', async () => {
    const compte = (id: number) => ({ id, email: `compte${id}@exemple.test` });
    const decalages: string[] = [];
    server.use(
      http.get('http://localhost:8000/users/', ({ request }) => {
        const { searchParams } = new URL(request.url);
        const offset = Number(searchParams.get('offset'));
        decalages.push(String(offset));
        return HttpResponse.json({
          count: 120,
          next: null,
          previous: null,
          results: Array.from({ length: offset ? 20 : 100 }, (_, i) =>
            compte(offset + i + 1),
          ),
        });
      }),
    );
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.data?.results).toHaveLength(120));
    expect(decalages).toEqual(['0', '100']);
  });

  test('returns an error when the API fails', async () => {
    server.use(
      http.get('http://localhost:8000/users/', () => HttpResponse.error()),
    );
    const wrapper = createWrapper();
    const { result } = renderHook(() => useUsers(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

// ─── useCreateUser ────────────────────────────────────────────────────────────

describe('useCreateUser', () => {
  test('calls the POST endpoint and invokes onSuccess callback', async () => {
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCreateUser({ onSuccess }), {
      wrapper,
    });

    result.current.mutate({
      email: 'new@guiss.sn',
      phone_number: '+221 77 999 00 01',
      role: 'DOCTEUR',
      first_name: 'Fatou',
      last_name: 'Diallo',
      title: 'MME',
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  test('enters an error state when the API returns a 400', async () => {
    server.use(
      http.post('http://localhost:8000/users/admin/create/', () =>
        HttpResponse.json(
          { email: ['This email already exists.'] },
          { status: 400 },
        ),
      ),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useCreateUser(), { wrapper });

    result.current.mutate({
      email: 'alice@guiss.sn',
      phone_number: '+221 77 000 00 01',
      role: 'STAFF',
      first_name: 'Alice',
      last_name: 'Dupont',
      title: '',
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  test('posts to the correct endpoint URL', async () => {
    let capturedUrl = '';
    server.use(
      http.post('http://localhost:8000/users/admin/create/', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ id: 10 }, { status: 201 });
      }),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useCreateUser(), { wrapper });

    result.current.mutate({
      email: 'x@y.com',
      phone_number: '12345678',
      role: 'STAFF',
      first_name: 'X',
      last_name: 'Y',
      title: '',
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('/users/admin/create/');
  });
});

// ─── useToggleActive ──────────────────────────────────────────────────────────

describe('useToggleActive', () => {
  test('patches the user active status and invokes onSuccess', async () => {
    const onSuccess = vi.fn();
    const wrapper = createWrapper();
    const { result } = renderHook(() => useToggleActive({ onSuccess }), {
      wrapper,
    });

    result.current.mutate({ id: 1, is_active: false });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  test('calls the correct endpoint URL with the user id', async () => {
    let capturedUrl = '';
    server.use(
      http.patch(
        'http://localhost:8000/users/:id/toggle-active/',
        ({ request }) => {
          capturedUrl = request.url;
          return HttpResponse.json({ id: 3, is_active: true });
        },
      ),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useToggleActive(), { wrapper });

    result.current.mutate({ id: 3, is_active: true });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(capturedUrl).toContain('/users/3/toggle-active/');
  });

  test('sends the is_active value in the request body', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.patch(
        'http://localhost:8000/users/:id/toggle-active/',
        async ({ request }) => {
          capturedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ id: 2, is_active: false });
        },
      ),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useToggleActive(), { wrapper });

    result.current.mutate({ id: 2, is_active: false });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect((capturedBody as Record<string, unknown> | null)?.is_active).toBe(
      false,
    );
  });
});
