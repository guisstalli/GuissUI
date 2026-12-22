import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { usePrestations } from '../get-prestations';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('usePrestations', () => {
  test('récupère les prestations au-delà de 200 via offset', async () => {
    const all = Array.from({ length: 250 }, (_, i) => ({
      id: i + 1,
      libelle: `Prestation ${i + 1}`,
    }));
    const offsets: number[] = [];
    server.use(
      http.get(`${env.API_URL}/billing/prestations/`, ({ request }) => {
        const url = new URL(request.url);
        const limit = Number(url.searchParams.get('limit'));
        const offset = Number(url.searchParams.get('offset') ?? 0);
        offsets.push(offset);
        return HttpResponse.json({
          count: all.length,
          next: null,
          previous: null,
          results: all.slice(offset, offset + limit),
        });
      }),
    );

    const { result } = renderHook(() => usePrestations(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(250);
    expect(offsets).toEqual([0, 200]);
  });
});
