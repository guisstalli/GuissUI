import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { patientsHandlers } from '@/testing/mocks/handlers/patients';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import PatientDetailPage from '../page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({ id: '1' }),
  usePathname: () => '/patients/1',
  useSearchParams: () => new URLSearchParams('tab=exams'),
}));

vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function afficher() {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <PatientDetailPage />
    </QueryClientProvider>,
  );
  return user;
}

beforeEach(() => server.use(...patientsHandlers));

describe('Fiche patient — examens', () => {
  test("un échec de chargement des examens n'est pas présenté comme « aucun examen »", async () => {
    server.use(
      http.get(`${env.API_URL}/depistage/patients/:id/examens/`, () =>
        HttpResponse.json({ detail: 'erreur' }, { status: 500 }),
      ),
    );
    afficher();

    const alerte = await screen.findByRole('alert');
    expect(alerte).toHaveTextContent(/Impossible de charger les examens/);
    expect(
      screen.queryByText('Aucun examen réalisé pour ce patient'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });

  test('« Réessayer » recharge les examens', async () => {
    let appels = 0;
    server.use(
      http.get(`${env.API_URL}/depistage/patients/:id/examens/`, () => {
        appels += 1;
        return appels === 1
          ? HttpResponse.json({ detail: 'erreur' }, { status: 500 })
          : HttpResponse.json({ adult: [], child: [] });
      }),
    );
    const user = afficher();

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByText('Aucun examen réalisé pour ce patient'),
    ).toBeVisible();
    expect(appels).toBe(2);
  });
});
