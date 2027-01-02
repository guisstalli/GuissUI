import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import {
  useAppliquerNettoyage,
  useRestaurerNettoyage,
  useSimulerNettoyage,
} from '../nettoyage';
import { useFusionnerSites } from '../sites';

let client: QueryClient;
beforeEach(() => {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  useNotifications.setState({ notifications: [] });
});

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const erreurs = () =>
  useNotifications.getState().notifications.filter((n) => n.type === 'error');

describe('useRestaurerNettoyage — refus du serveur', () => {
  it.each([404, 409])(
    'un refus %i affiche UN seul message, celui du serveur',
    async (statut) => {
      const detail = 'Archive introuvable : /tmp/x.json.';
      server.use(
        http.post(
          `${env.API_URL}/analytics/qualite/nettoyage/:id/restaurer/`,
          () => HttpResponse.json({ detail }, { status: statut }),
        ),
      );
      const { result } = renderHook(() => useRestaurerNettoyage(), { wrapper });

      act(() => result.current.mutate(1));
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(erreurs()).toHaveLength(1);
      expect(erreurs()[0].title).toBe('Restauration impossible');
      expect(erreurs()[0].message).toBe(detail);
    },
  );
});

describe('écriture sans réponse', () => {
  const qualite = (chemin: string) =>
    `${env.API_URL}/analytics/qualite/${chemin}`;
  const demande = { jour: '2026-10-23', operation: 'doublons' as const };
  const ecritures = [
    {
      geste: 'nettoyer',
      adresse: qualite('nettoyage/'),
      rendre: () =>
        renderHook(() => useAppliquerNettoyage(), { wrapper }).result,
      entree: demande,
      message: /Le nettoyage a peut-être été fait/,
    },
    {
      geste: 'restaurer',
      adresse: qualite('nettoyage/:id/restaurer/'),
      rendre: () =>
        renderHook(() => useRestaurerNettoyage(), { wrapper }).result,
      entree: 1,
      message: /La restauration a peut-être été faite/,
    },
    {
      geste: 'réunir deux sites',
      adresse: qualite('sites/fusion/'),
      rendre: () => renderHook(() => useFusionnerSites(), { wrapper }).result,
      entree: { garde: 7, doublons: [8] },
      message: /Les sites sont peut-être réunis/,
    },
  ];

  it.each(
    ecritures.flatMap((ecriture) => [
      { ...ecriture, panne: 'réseau', reponse: () => HttpResponse.error() },
      {
        ...ecriture,
        panne: '504',
        reponse: () => new HttpResponse(null, { status: 504 }),
      },
    ]),
  )(
    '$geste ($panne) : dit de vérifier, une seule fois, et relit',
    async ({ adresse, rendre, entree, message, reponse }) => {
      client.setQueryData(['qualite', 'nettoyage', 'historique'], []);
      server.use(http.post(adresse, reponse));
      const result = rendre();

      act(() => result.current.mutate(entree as never));
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(erreurs()).toHaveLength(1);
      expect(erreurs()[0]).toMatchObject({
        title: 'Pas de réponse du serveur',
        message: expect.stringMatching(message),
      });
      expect(
        client.getQueryState(['qualite', 'nettoyage', 'historique'])
          ?.isInvalidated,
      ).toBe(true);
    },
  );

  it('un refus reste un refus : rien n’a été modifié', async () => {
    server.use(
      http.post(qualite('sites/fusion/'), () =>
        HttpResponse.json({}, { status: 400 }),
      ),
    );
    const { result } = renderHook(() => useFusionnerSites(), { wrapper });
    act(() => result.current.mutate({ garde: 7, doublons: [8] }));
    await waitFor(() => expect(erreurs()).toHaveLength(1));
    expect(erreurs()[0]).toMatchObject({
      title: 'Fusion impossible',
      message: 'Rien n’a été modifié.',
    });
  });

  it('une simulation n’écrit rien : elle garde son message', async () => {
    server.use(
      http.post(qualite('nettoyage/simulation/'), () =>
        HttpResponse.json({}, { status: 404 }),
      ),
    );
    const { result } = renderHook(() => useSimulerNettoyage(), { wrapper });
    act(() => result.current.mutate(demande));
    await waitFor(() => expect(erreurs()).toHaveLength(1));
    expect(erreurs()[0].title).toBe('Simulation impossible');
  });
});
