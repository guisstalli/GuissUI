import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rtlRender } from '@/testing/test-utils';

import { api } from '../api-client';
import { CLE_MES_CAPACITES, useHasCapability } from '../capabilities';
import { VeilleDroits } from '../veille-droits';

vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '1', name: 'A', email: 'a@exemple.sn', role: 'DOCTEUR' },
  }),
}));

const CAPACITES = `${env.API_URL}/users/me/capabilities/`;
let lectures = 0;
const avecDroits = (...capabilities: string[]) =>
  server.use(
    http.get(CAPACITES, () => {
      lectures += 1;
      return HttpResponse.json({ capabilities, is_superuser: false });
    }),
  );

function Bouton() {
  return useHasCapability('patients.delete') ? <p>Supprimer</p> : <p>Rien</p>;
}

let client: QueryClient;
async function ouvrir() {
  avecDroits('patients.read', 'patients.delete');
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  rtlRender(
    <QueryClientProvider client={client}>
      <VeilleDroits />
      <Bouton />
    </QueryClientProvider>,
  );
  await screen.findByText('Supprimer');
}

const annonces = () =>
  useNotifications
    .getState()
    .notifications.map(({ title, message }) => `${title} ${message}`);

const supprimer = () => api.delete('/depistage/patients/1/').catch((e) => e);

beforeEach(() => {
  lectures = 0;
  useNotifications.setState({ notifications: [] });
  server.use(
    http.delete(`${env.API_URL}/depistage/patients/:id/`, () =>
      HttpResponse.json({ detail: 'Refusé' }, { status: 403 }),
    ),
  );
});

describe('VeilleDroits', () => {
  test('droits changés à une relecture : la personne est prévenue', async () => {
    await ouvrir();
    expect(annonces()).toEqual([]);

    avecDroits('patients.read');
    await act(() => client.invalidateQueries({ queryKey: CLE_MES_CAPACITES }));

    expect(await screen.findByText('Rien')).toBeInTheDocument();
    await waitFor(() =>
      expect(annonces()).toEqual([
        "Vos droits viennent de changer. La page s'est mise à jour.",
      ]),
    );
  });

  test('mêmes droits, dans un autre ordre : aucune annonce', async () => {
    await ouvrir();
    avecDroits('patients.delete', 'patients.read');
    await act(() => client.invalidateQueries({ queryKey: CLE_MES_CAPACITES }));
    expect(lectures).toBe(2);
    expect(annonces()).toEqual([]);
  });

  test('refus après un retrait de droit : le dit une fois, et le bouton part', async () => {
    await ouvrir();
    avecDroits('patients.read');

    await act(async () => {
      await Promise.all([supprimer(), supprimer()]);
    });

    expect(await screen.findByText('Rien')).toBeInTheDocument();
    await waitFor(() =>
      expect(annonces()).toEqual([
        'Action refusée Vos droits ont changé. La page est à jour.',
      ]),
    );
    // Une lecture à l'ouverture, une seule après les deux refus.
    expect(lectures).toBe(2);
  });

  test('refus sans changement : ne prétend pas que les droits ont changé', async () => {
    await ouvrir();
    await act(supprimer);
    await waitFor(() =>
      expect(annonces()).toEqual([
        "Accès refusé Vous n'avez pas les permissions nécessaires pour cette action.",
      ]),
    );
  });

  test('relecture en panne : reste le refus ordinaire', async () => {
    await ouvrir();
    server.use(http.get(CAPACITES, () => HttpResponse.error()));
    await act(supprimer);
    await waitFor(() => expect(annonces()).toHaveLength(1));
    expect(annonces()[0]).toMatch(/^Accès refusé/);
  });

  test('refus silencieux : les droits se relisent, l’écran parle seul', async () => {
    await ouvrir();
    avecDroits('patients.read');
    await act(() =>
      api
        .delete('/depistage/patients/1/', {
          silentForbidden: true,
          silentErrors: true,
        })
        .catch((e) => e),
    );
    expect(await screen.findByText('Rien')).toBeInTheDocument();
    expect(annonces()).toEqual([]);
  });

  test('un refus silencieux ne fait pas taire celui d’un autre appel', async () => {
    await ouvrir();
    await act(async () => {
      await Promise.all([
        api
          .delete('/depistage/patients/1/', {
            silentForbidden: true,
            silentErrors: true,
          })
          .catch((e) => e),
        supprimer(),
      ]);
    });
    await waitFor(() => expect(annonces()).toHaveLength(1));
  });

  test('un refus sur la lecture des droits ne se relit pas en boucle', async () => {
    server.use(
      http.get(CAPACITES, () => {
        lectures += 1;
        return HttpResponse.json({ detail: 'Refusé' }, { status: 403 });
      }),
    );
    await api.get('/users/me/capabilities/').catch((e) => e);
    await new Promise((fin) => setTimeout(fin, 50));
    expect(lectures).toBe(1);
  });
});
