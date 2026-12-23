import { delay, http, HttpResponse } from 'msw';
import { getSession, signOut } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { api } from '../api-client';

const URL_TEST = `${env.API_URL}/essai/`;
const SESSION = '*/api/auth/session';
const session = (accessToken: string, error?: string) =>
  ({
    user: { id: '1', role: 'STAFF' },
    accessToken,
    error,
    expires: '',
  }) as any;

const annonces = vi.fn();

beforeEach(() => {
  vi.mocked(signOut).mockClear();
  vi.mocked(getSession).mockReset().mockResolvedValue(session('ancien'));
  annonces.mockClear();
  useNotifications.setState({ notifications: [], addNotification: annonces });
});

describe('401 : ne déconnecter que si la session est vraiment perdue', () => {
  const refuserAncien = () =>
    server.use(
      http.post(URL_TEST, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer nouveau'
          ? HttpResponse.json({ ok: true })
          : HttpResponse.json({ message: 'expiré' }, { status: 401 }),
      ),
    );

  it('rejoue avec le jeton renouvelé', async () => {
    refuserAncien();
    server.use(http.get(SESSION, () => HttpResponse.json(session('nouveau'))));
    await expect(api.post('/essai/', { a: 1 })).resolves.toEqual({ ok: true });
    expect(signOut).not.toHaveBeenCalled();
  });

  it.each([
    ['le serveur de session ne répond pas', () => HttpResponse.error()],
    [
      'le serveur de session redémarre',
      () => new HttpResponse('<html>', { status: 502 }),
    ],
    [
      'le renouvellement est momentanément impossible',
      () => HttpResponse.json(session('ancien', 'RenouvellementIndisponible')),
    ],
  ])('garde la session quand %s', async (_nom, repondre) => {
    refuserAncien();
    server.use(http.get(SESSION, repondre));
    await expect(api.post('/essai/', { a: 1 })).rejects.toMatchObject({
      status: 503,
    });
    expect(signOut).not.toHaveBeenCalled();
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Connexion interrompue' }),
    );
  });

  it.each([
    ['absente', () => HttpResponse.json({})],
    [
      'refusée',
      () => HttpResponse.json(session('a', 'RefreshAccessTokenError')),
    ],
    ['révoquée (même jeton)', () => HttpResponse.json(session('ancien'))],
  ])('déconnecte quand la session est %s', async (_nom, repondre) => {
    refuserAncien();
    server.use(http.get(SESSION, repondre));
    await expect(api.post('/essai/', { a: 1 })).rejects.toThrow('Unauthorized');
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

describe('délai maximal', () => {
  it('abandonne un enregistrement sans réponse et le dit', async () => {
    server.use(
      http.post(URL_TEST, async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
    await expect(
      api.post('/essai/', {}, { delaiMs: 30 }),
    ).rejects.toMatchObject({ name: 'DelaiDepasseError' });
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Pas de réponse du serveur' }),
    );
  });

  it("laisse l'arrêt demandé par l'appelant rester un arrêt", async () => {
    server.use(
      http.get(URL_TEST, async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
    const controleur = new AbortController();
    const promesse = api.get('/essai/', { signal: controleur.signal });
    setTimeout(() => controleur.abort(), 10);
    await expect(promesse).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('429', () => {
  it.each([
    ['en-tête', { 'Retry-After': '42' }, {}],
    // Entre origines, l'en-tête n'est lisible que si l'API l'expose.
    [
      'corps',
      {},
      { message: 'Requête ralentie. Disponible dans 42 secondes.' },
    ],
  ])('annonce la limite et la durée (%s)', async (_nom, headers, corps) => {
    server.use(
      http.get(URL_TEST, () =>
        HttpResponse.json({ extra: {}, ...corps }, { status: 429, headers }),
      ),
    );
    await expect(api.get('/essai/')).rejects.toMatchObject({ status: 429 });
    expect(annonces).toHaveBeenCalledWith({
      type: 'error',
      title: 'Limite atteinte',
      message: 'Trop de demandes en peu de temps. Réessayez dans 42 secondes.',
    });
  });
});
