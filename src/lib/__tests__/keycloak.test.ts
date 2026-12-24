import type { Account, User } from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Appels serveur à serveur vers le compte unique et l'API : `fetch` est simulé
 * directement, chaque cas porte sur la réponse HTTP elle-même.
 */
const ISSUER = 'https://auth.exemple.sn/realms/guiss';
const appel =
  vi.fn<(url: string, options?: RequestInit) => Promise<Response>>();
const fetchOrigine = globalThis.fetch;

const reponse = (status: number, corps: unknown = {}) =>
  new Response(status === 204 ? null : JSON.stringify(corps), { status });
const jeton = (expMs: number) =>
  `e.${Buffer.from(JSON.stringify({ exp: Math.floor(expMs / 1000) })).toString('base64url')}.s`;
const corpsEnvoye = (n = 0) => String(appel.mock.calls[n][1]?.body);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('AUTH_MODE', 'keycloak');
  vi.stubEnv('KEYCLOAK_ISSUER', `${ISSUER}/`);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  appel.mockReset();
  globalThis.fetch = appel as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = fetchOrigine;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function profil(statut: number, corps: unknown = {}) {
  appel.mockResolvedValue(reponse(statut, corps));
  const { fournisseurKeycloak } = await import('../keycloak');
  return fournisseurKeycloak().profile(
    { sub: 'sub-1', email: 'a@exemple.sn' },
    { access_token: 'acces' },
  );
}

describe('réglage du mode de connexion', () => {
  it('garde le mot de passe seul quand rien n’est réglé', async () => {
    vi.stubEnv('AUTH_MODE', '');
    vi.stubEnv('KEYCLOAK_ISSUER', '');
    const { authOptions } = await import('../auth-options');
    expect(authOptions.providers.map((p) => p.id)).toEqual(['credentials']);
  });

  it.each([
    ['dual', ['keycloak', 'credentials']],
    ['keycloak', ['keycloak']],
  ])('%s', async (mode, attendus) => {
    vi.stubEnv('AUTH_MODE', mode);
    const { authOptions } = await import('../auth-options');
    expect(authOptions.providers.map((p) => p.id)).toEqual(attendus);
  });

  it.each([
    ['keycloack', ISSUER],
    ['dual', ''],
  ])('refuse de démarrer mal réglé (%s)', async (mode, issuer) => {
    vi.stubEnv('AUTH_MODE', mode);
    vi.stubEnv('KEYCLOAK_ISSUER', issuer);
    await expect(import('@/config/keycloak-serveur')).rejects.toThrow(/AUTH/);
  });
});

describe('compte unique', () => {
  it('prend le rôle dans l’API, jamais dans le jeton', async () => {
    const compte = await profil(200, {
      id: 7,
      email: 'a@exemple.sn',
      role: 'STAFF',
      profile: { first_name: 'Awa', last_name: 'Exemple' },
    });
    expect(compte).toEqual({
      id: '7',
      email: 'a@exemple.sn',
      name: 'Awa Exemple',
      role: 'STAFF',
    });
  });

  it.each([
    [401, 'COMPTE_NON_HABILITE'],
    [403, 'COMPTE_NON_HABILITE'],
    [500, 'SERVICE_INDISPONIBLE'],
  ])('HTTP %i de l’API → %s', async (statut, refus) => {
    expect(await profil(statut)).toMatchObject({ refus, role: '' });
  });

  it('refusé, ferme la session commune pour permettre un autre compte', async () => {
    appel.mockResolvedValue(reponse(204));
    const { authOptions } = await import('../auth-options');
    const suite = await authOptions.callbacks!.signIn!({
      user: { id: 'x', role: '', refus: 'COMPTE_NON_HABILITE' } as User,
      account: { provider: 'keycloak', refresh_token: 'r1' } as Account,
    });
    expect(suite).toBe('/auth/login?error=COMPTE_NON_HABILITE');
    expect(appel.mock.calls[0][0]).toBe(
      `${ISSUER}/protocol/openid-connect/logout`,
    );
    expect(corpsEnvoye()).toContain('refresh_token=r1');
  });

  it('la déconnexion ferme la session commune, sauf pour un mot de passe', async () => {
    appel.mockResolvedValue(reponse(204));
    const { authOptions } = await import('../auth-options');
    const sortir = authOptions.events!.signOut!;
    await sortir({ token: { refreshToken: 'r2' } } as never);
    expect(appel).not.toHaveBeenCalled();
    await sortir({
      token: { refreshToken: 'r2', source: 'keycloak' },
    } as never);
    expect(appel).toHaveBeenCalledOnce();
  });
});

describe('renouvellement par le compte unique', () => {
  const token = (): JWT => ({
    accessToken: jeton(Date.now() - 1000),
    refreshToken: jeton(Date.now() + 1_800_000),
    expiresAt: Date.now() - 1000,
    source: 'keycloak',
  });

  it('demande un nouveau jeton au compte unique, pas à l’API', async () => {
    const access = jeton(Date.now() + 600_000);
    appel.mockResolvedValue(
      reponse(200, { access_token: access, refresh_token: 'r3' }),
    );
    const { renouvelerJeton } = await import('../session-refresh');
    expect(await renouvelerJeton(token())).toMatchObject({
      accessToken: access,
      refreshToken: 'r3',
      error: undefined,
    });
    expect(appel.mock.calls[0][0]).toBe(
      `${ISSUER}/protocol/openid-connect/token`,
    );
    expect(corpsEnvoye()).toContain('client_id=guiss-ui');
  });

  it('ferme la session quand le compte unique refuse le jeton', async () => {
    appel.mockResolvedValue(reponse(400, { error: 'invalid_grant' }));
    const { renouvelerJeton } = await import('../session-refresh');
    expect((await renouvelerJeton(token())).error).toBe(
      'RefreshAccessTokenError',
    );
    expect(appel).toHaveBeenCalledOnce();
  });
});
