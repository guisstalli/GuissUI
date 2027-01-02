import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { useMyCapabilities } from '@/lib/capabilities';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, userEvent } from '@/testing/test-utils';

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
const afficher = (
  garde: Partial<Parameters<typeof PageGardee>[0]> = {
    permission: 'ai-reports:view',
  },
  contenu: React.ReactNode = <p>Contenu</p>,
) =>
  rtlRender(
    <QueryWrapper>
      <PageGardee titre="Rapports IA" droit="ai.reports.view" {...garde}>
        {contenu}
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

describe('panne des droits', () => {
  const panne = () => new HttpResponse(null, { status: 500 });

  test.each([
    ['une capacité seule', { capability: 'billing.view' }],
    [
      'une permission que le serveur arbitre',
      { permission: 'ai-reports:view' },
    ],
  ] as const)(
    '%s : une panne, pas un refus, et on réessaie',
    async (_, garde) => {
      server.use(
        http.get(CAPACITES, panne, { once: true }),
        http.get(CAPACITES, () =>
          HttpResponse.json({
            capabilities: ['ai.reports.view', 'billing.view'],
            is_superuser: false,
          }),
        ),
      );
      afficher(garde);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        /Impossible de vérifier vos droits.*Ce n'est pas un refus/,
      );
      expect(
        screen.getByRole('heading', { name: 'Rapports IA' }),
      ).toBeInTheDocument();
      expect(screen.queryByText(/pas accès/)).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
      expect(await screen.findByText('Contenu')).toBeInTheDocument();
    },
  );

  test('le rôle suffit : la page reste ouverte, sans redemander en boucle', async () => {
    let demandes = 0;
    server.use(
      http.get(CAPACITES, () => {
        demandes += 1;
        return panne();
      }),
    );
    function Menu() {
      useMyCapabilities();
      return <p>Contenu</p>;
    }
    afficher({ permission: 'patients:view' }, <Menu />);
    expect(await screen.findByText('Contenu')).toBeInTheDocument();
    await new Promise((fin) => setTimeout(fin, 300));
    expect(screen.getByText('Contenu')).toBeInTheDocument();
    expect(demandes).toBeLessThan(3);
  });

  test('un droit que seul le rôle décide reste un refus', async () => {
    server.use(http.get(CAPACITES, panne));
    afficher({ permission: 'quality:view' });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Vous n'avez pas accès à cette page",
    );
  });
});
