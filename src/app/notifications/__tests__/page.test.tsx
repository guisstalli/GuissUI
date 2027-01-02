import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import ReglagesNotificationsPage from '../../parametres/notifications/page';
import NotificationsPage from '../page';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));

vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '1', name: 'A', email: 'a@exemple.sn', role: 'STAFF' },
  }),
}));

const DROITS = `${env.API_URL}/users/me/capabilities/`;
const droits = (...capabilities: string[]) =>
  server.use(
    http.get(DROITS, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
  );
const droitsEnPanne = () =>
  server.use(
    http.get(DROITS, () => new HttpResponse(null, { status: 500 }), {
      once: true,
    }),
  );

const afficher = (page: React.ReactNode) =>
  rtlRender(<QueryWrapper>{page}</QueryWrapper>);

describe('page Notifications', () => {
  test('sans permission : ses notifications, sans lien vers les réglages', async () => {
    droits();
    afficher(<NotificationsPage />);

    await screen.findByRole('tab', { name: /Pour moi/ });

    expect(
      screen.queryByRole('tab', { name: /À appeler/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Réglages' }),
    ).not.toBeInTheDocument();
  });

  test('avec les deux permissions : toutes les vues, et la vue va dans l’adresse', async () => {
    droits('notifications.appels', 'notifications.reglages');
    afficher(<NotificationsPage />);

    expect(
      await screen.findByRole('link', { name: 'Réglages' }),
    ).toHaveAttribute('href', '/parametres/notifications');
    await userEvent.click(screen.getByRole('tab', { name: 'Envois' }));

    expect(window.location.search).toBe('?vue=envois');
  });

  test('droits illisibles : le dit et laisse réessayer', async () => {
    droits('notifications.appels');
    droitsEnPanne();
    afficher(<NotificationsPage />);

    await screen.findByText(/Vos droits n’ont pas pu être lus/);
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await screen.findByRole('tab', { name: /À appeler/ });
  });
});

describe('page des réglages', () => {
  test('refusée sans la permission', async () => {
    droits('notifications.appels');
    afficher(<ReglagesNotificationsPage />);

    await screen.findByText("Vous n'avez pas accès à cette page");
  });

  test('ouverte avec la permission, après une panne de lecture des droits', async () => {
    droits('notifications.reglages');
    droitsEnPanne();
    afficher(<ReglagesNotificationsPage />);

    await screen.findByText('Vos droits n’ont pas pu être lus.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await screen.findByRole('switch', { name: 'Demande reçue' });
  });
});
