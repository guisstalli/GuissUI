import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import {
  dashboardHandlers,
  mockDashboard,
} from '@/testing/mocks/handlers/dashboard';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen } from '@/testing/test-utils';

import DashboardPage from '../page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/tableau-de-bord',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    theme = true,
    soleil = false,
  }: {
    children: React.ReactNode;
    title: string;
    theme?: boolean;
    soleil?: boolean;
  }) => (
    <>
      <h1>{title}</h1>
      {theme && <p>Bouton du thème</p>}
      {soleil && <p>Bouton plein soleil</p>}
      {children}
    </>
  ),
}));

const utilisateur = vi.hoisted(() => ({
  role: 'SUPERUSER' as string,
}));

vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: {
      name: 'Dr Fatou Wade',
      email: 'f@guiss.sn',
      role: utilisateur.role,
    },
  }),
}));

// recharts mesure le DOM : sans objet ici, le graphique a son propre test.
vi.mock('@/features/dashboard/components/exams-chart', () => ({
  ExamsChart: () => <p>Graphique des examens</p>,
}));

function afficher() {
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <DashboardPage />
    </QueryClientProvider>,
  );
}

describe('Tableau de bord — charte v13', () => {
  test('l’en-tête n’a que les notifications : ni thème ni plein soleil', () => {
    server.use(...dashboardHandlers);
    afficher();
    expect(
      screen.getByRole('heading', { name: 'Tableau de bord' }),
    ).toBeVisible();
    expect(screen.queryByText('Bouton du thème')).not.toBeInTheDocument();
    expect(screen.queryByText('Bouton plein soleil')).not.toBeInTheDocument();
  });

  test('affiche les quatre effectifs du jour', async () => {
    server.use(...dashboardHandlers);
    afficher();

    expect(await screen.findByText('340')).toBeVisible();
    expect(screen.getByText('17')).toBeVisible();
    expect(screen.getByText('120')).toBeVisible();
    expect(screen.getByText("Rendez-vous aujourd'hui")).toBeVisible();
  });

  test('chaque effectif est un lien vers sa liste pour qui en a la permission', async () => {
    server.use(...dashboardHandlers);
    afficher();

    const lien = await screen.findByRole('link', {
      name: /Examens aujourd'hui/,
    });
    expect(lien).toHaveTextContent('17');
    expect(lien).toHaveTextContent('12 adultes, 5 enfants');
    expect(lien).toHaveAttribute('href', '/exams');
    expect(screen.getByRole('link', { name: /^Patients/ })).toHaveAttribute(
      'href',
      '/patients',
    );
  });

  test('un échec de chargement est annoncé, jamais affiché en zéros', async () => {
    server.use(
      http.get(`${env.API_URL}/dashboard/`, () =>
        HttpResponse.json({ detail: 'erreur' }, { status: 500 }),
      ),
    );
    afficher();

    const alerte = await screen.findByRole('alert');
    expect(alerte).toHaveTextContent(/ne sont pas des zéros/);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  test("sans permission sur les rendez-vous, l'effectif n'est pas un lien", async () => {
    utilisateur.role = 'DATA_ENTRY';
    server.use(...dashboardHandlers);
    afficher();

    await screen.findByText('340');
    expect(
      screen.queryByRole('link', { name: /Rendez-vous aujourd'hui/ }),
    ).not.toBeInTheDocument();
    utilisateur.role = 'SUPERUSER';
  });

  test('le chiffre des rendez-vous du jour reste neutre même avec des rendez-vous en attente', async () => {
    server.use(
      http.get(`${env.API_URL}/dashboard/`, () =>
        HttpResponse.json({
          ...mockDashboard,
          rendez_vous: {
            ...mockDashboard.rendez_vous,
            today: { total: 5, by_statut: { en_attente: 3, confirme: 2 } },
            pending_count: 3,
          },
        }),
      ),
    );
    afficher();

    const lien = await screen.findByRole('link', {
      name: /Rendez-vous aujourd'hui/,
    });
    expect(lien).toHaveTextContent('3 en attente');
    expect(lien).toHaveTextContent('2 confirmés');
    expect(lien).not.toHaveTextContent('À surveiller');
    expect(lien.innerHTML).not.toMatch(/amber|warning/);
    // L'alerte de réservations en attente suffit à signaler l'attente.
    expect(
      await screen.findByText(/réservations? en attente de confirmation/),
    ).toBeVisible();
  });
});
