import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen } from '@/testing/test-utils';

import { NotificationPanel } from '../notification-panel';

const afficher = () =>
  rtlRender(
    <QueryWrapper>
      <NotificationPanel />
    </QueryWrapper>,
  );

test('mène à la page des notifications', async () => {
  afficher();

  await screen.findByText('Nouveau rendez-vous');

  expect(
    screen.getByRole('link', { name: 'Voir toutes les notifications' }),
  ).toHaveAttribute('href', '/notifications');
});

test('un échec ne dit pas « Aucune notification »', async () => {
  server.use(
    http.get(
      `${env.API_URL}/notifications/`,
      () => new HttpResponse(null, { status: 500 }),
    ),
  );
  afficher();

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Vos notifications n’ont pas pu être chargées.',
  );
  expect(screen.queryByText('Aucune notification')).not.toBeInTheDocument();
});
