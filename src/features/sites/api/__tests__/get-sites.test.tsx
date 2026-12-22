import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { useSites } from '../get-sites';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

const makeSites = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    libelle: `Site ${i + 1}`,
    code: `site-${i + 1}`,
    is_active: true,
  }));

describe('useSites (limit sans offset)', () => {
  test('charge tous les sites au-delà de la première page', async () => {
    const all = makeSites(5);
    server.use(
      http.get(`${env.API_URL}/depistage/sites/`, ({ request }) => {
        const url = new URL(request.url);
        const limit = Number(url.searchParams.get('limit'));
        const offset = Number(url.searchParams.get('offset') ?? 0);
        return HttpResponse.json({
          count: all.length,
          next: null,
          previous: null,
          results: all.slice(offset, offset + limit),
        });
      }),
    );

    const { result } = renderHook(() => useSites({ params: { limit: 2 } }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.results).toHaveLength(5);
    expect(result.current.data?.count).toBe(5);
  });
});
