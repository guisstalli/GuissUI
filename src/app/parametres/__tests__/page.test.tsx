import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import ParametresPage from '@/app/parametres/page';
import { env } from '@/config/env';
import type { MyCapabilities } from '@/lib/capabilities';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen } from '@/testing/test-utils';

import nextConfig from '../../../../next.config.mjs';

vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => children,
}));
const personne = vi.hoisted(() => ({ user: null as { role: string } | null }));
vi.mock('@/lib/auth', () => ({ useUser: () => personne }));

const avecDroits = (capabilities: MyCapabilities['capabilities']) =>
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
  );

const ouvrir = () =>
  rtlRender(
    <QueryWrapper>
      <ParametresPage />
    </QueryWrapper>,
  );

beforeEach(() => {
  personne.user = null;
  window.localStorage.clear();
  server.use(
    http.get(
      `${env.API_URL}/clinic/settings/`,
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get(`${env.API_URL}/billing/preferences/`, () =>
      HttpResponse.json({
        prefixe_facture: 'GUI',
        conditions_paiement: '',
        mention_legale: '',
      }),
    ),
  );
});

describe('page Paramètres', () => {
  test('n’a plus d’onglet « Rappels RDV », et s’ouvre sur la facturation', async () => {
    avecDroits([]);
    // Dernier onglet ouvert avant sa suppression.
    window.localStorage.setItem('guiss.tab.parametres', 'rappels');
    ouvrir();

    expect(await screen.findByDisplayValue('GUI')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Facturation' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.queryByRole('tab', { name: /Rappels/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Régler les notifications' }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['ADMIN', true],
    ['SUPERUSER', true],
    ['DOCTEUR', false],
  ])('onglet « Assistant IA » pour %s : %s', async (role, visible) => {
    personne.user = { role };
    avecDroits([]);
    ouvrir();
    await screen.findByDisplayValue('GUI');

    expect(screen.queryAllByRole('tab', { name: 'Assistant IA' })).toHaveLength(
      visible ? 1 : 0,
    );
  });

  test('mène aux réglages des notifications avec la permission', async () => {
    avecDroits(['notifications.reglages']);
    ouvrir();
    expect(
      await screen.findByRole('link', { name: 'Régler les notifications' }),
    ).toHaveAttribute('href', '/parametres/notifications');
  });

  test('une adresse gardée vers l’ancien onglet mène à ces réglages', async () => {
    const redirections = await nextConfig.redirects();
    expect(redirections).toContainEqual({
      source: '/parametres',
      has: [{ type: 'query', key: 'tab', value: 'rappels' }],
      destination: '/parametres/notifications',
      permanent: false,
    });
  });
});
