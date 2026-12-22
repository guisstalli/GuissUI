import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { useSites } from '@/features/sites/api/get-sites';
import { server } from '@/testing/mocks/server';

import { fetchAllPages } from '../fetch-all-pages';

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

describe('fetchAllPages', () => {
  test('suit les pages suivantes avec offset jusqu au total', async () => {
    const pages: number[] = [];
    const all = Array.from({ length: 5 }, (_, i) => i);

    const res = await fetchAllPages<number>(async ({ limit, offset }) => {
      pages.push(offset);
      return { count: all.length, results: all.slice(offset, offset + limit) };
    }, 2);

    expect(res.results).toEqual(all);
    expect(res.count).toBe(5);
    expect(pages).toEqual([0, 2, 4]);
  });

  test('s arrête sur une page vide sans boucler', async () => {
    const res = await fetchAllPages<number>(
      async ({ offset }) => ({
        count: 10,
        results: offset === 0 ? [1, 2] : [],
      }),
      2,
    );

    expect(res.results).toEqual([1, 2]);
    expect(res.count).toBe(10);
  });
});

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
