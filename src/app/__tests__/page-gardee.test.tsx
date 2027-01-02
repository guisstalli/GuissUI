import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import { PageGardee } from '../_page-gardee';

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

const CAPACITES = `${env.API_URL}/users/me/capabilities/`;
const afficher = () =>
  rtlRender(
    <QueryWrapper>
      <PageGardee
        titre="Rapports IA"
        droit="ai.reports.view"
        permission="ai-reports:view"
      >
        <p>Contenu</p>
      </PageGardee>
    </QueryWrapper>,
  );

test('vérification : le cadre et le titre restent, sans page blanche', () => {
  server.use(http.get(CAPACITES, () => new Promise(() => undefined)));
  afficher();
  expect(
    screen.getByRole('heading', { name: 'Rapports IA' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(
    'Vérification de vos droits…',
  );
  expect(screen.queryByText('Contenu')).not.toBeInTheDocument();
});

test('refus : nomme le droit dans le cadre de la page', async () => {
  server.use(
    http.get(CAPACITES, () =>
      HttpResponse.json({ capabilities: [], is_superuser: false }),
    ),
  );
  afficher();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Il vous manque le droit « Lire les rapports IA ».',
  );
  expect(screen.queryByText('Contenu')).not.toBeInTheDocument();
});

test('droit accordé : la page seule', async () => {
  server.use(
    http.get(CAPACITES, () =>
      HttpResponse.json({
        capabilities: ['ai.reports.view'],
        is_superuser: false,
      }),
    ),
  );
  afficher();
  expect(await screen.findByText('Contenu')).toBeInTheDocument();
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
});
