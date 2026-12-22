import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { useUserOptions } from '../get-users';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('useUserOptions (administration)', () => {
  test('charge tous les utilisateurs actifs au-delà de 200', async () => {
    const all = Array.from({ length: 230 }, (_, i) => ({
      id: i + 1,
      email: `u${i + 1}@guiss.sn`,
      role: 'DATA_ENTRY',
    }));
    server.use(
      http.get(`${env.API_URL}/users/`, ({ request }) => {
        const url = new URL(request.url);
        const limit = Number(url.searchParams.get('limit'));
        const offset = Number(url.searchParams.get('offset') ?? 0);
        return HttpResponse.json({
          count: all.length,
          results: all.slice(offset, offset + limit),
        });
      }),
    );

    const { result } = renderHook(() => useUserOptions(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.results).toHaveLength(230);
  });
});
