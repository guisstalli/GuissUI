/** Renvoyer la même saisie ne doit pas créer une deuxième fiche. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { useCreateDriver } from '@/features/drivers/api/create-driver';
import { useCreatePatient } from '@/features/patients/api/create-patient';
import { server } from '@/testing/mocks/server';

const enveloppe = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);
const identite = {
  name: 'Awa',
  last_name: 'Essai',
  date_de_naissance: '1990-01-01',
};

const annonces = vi.fn();
beforeEach(() => {
  annonces.mockClear();
  useNotifications.setState({ notifications: [], addNotification: annonces });
});

describe.each([
  ['patient', '/depistage/patients/create/', useCreatePatient],
  ['conducteur', '/conducteurs/create/', useCreateDriver],
])('identifiant d’envoi — %s', (_nom, chemin, useCreer) => {
  it('reste le même au renvoi, change après succès', async () => {
    const cles: (string | null)[] = [];
    let reponses = [
      () => HttpResponse.error(),
      () => HttpResponse.json({ message: 'panne' }, { status: 503 }),
      () => HttpResponse.json({ id: 1 }, { status: 201 }),
      () => HttpResponse.json({ id: 2 }, { status: 201 }),
    ];
    server.use(
      http.get(`${env.API_URL}/auth/me/`, () =>
        HttpResponse.json({}, { status: 401 }),
      ),
      http.post(`${env.API_URL}${chemin}`, ({ request }) => {
        cles.push(request.headers.get('Idempotency-Key'));
        const [suivante, ...reste] = reponses;
        reponses = reste;
        return suivante();
      }),
    );
    const { result } = renderHook(() => useCreer(), { wrapper: enveloppe });
    const envoyer = result.current.mutateAsync as (d: unknown) => Promise<any>;

    await expect(envoyer({ ...identite })).rejects.toThrow();
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Pas de réponse du serveur' }),
    );
    await expect(envoyer({ ...identite })).rejects.toThrow();
    await envoyer({ ...identite });
    await envoyer({ ...identite });

    expect(cles[0]).toBeTruthy();
    expect(cles.slice(0, 3)).toEqual([cles[0], cles[0], cles[0]]);
    expect(cles[3]).not.toBe(cles[0]);
  });
});
