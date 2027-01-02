import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Une petite panne ne doit pas déconnecter : seul un vrai refus du jeton ferme
 * la session. `fetch` est simulé directement : c'est un appel serveur à serveur,
 * et chaque cas porte sur la réponse HTTP elle-même (statut, en-tête, coupure).
 */
const H = 60 * 60 * 1000;

function jeton(expMs: number, marque = 'x') {
  const corps = Buffer.from(
    JSON.stringify({ exp: Math.floor(expMs / 1000), marque }),
  ).toString('base64url');
  return `e.${corps}.s`;
}

const reponse = (
  status: number,
  corps: unknown = {},
  headers: Record<string, string> = {},
) => new Response(JSON.stringify(corps), { status, headers });

const succes = (marque = 'nouveau') =>
  reponse(200, {
    access: jeton(Date.now() + H, marque),
    refresh: jeton(Date.now() + 100 * H, `r-${marque}`),
  });

const expiree = () => ({
  accessToken: jeton(Date.now() - 1000),
  refreshToken: jeton(Date.now() + 100 * H, 'ancien'),
  expiresAt: Date.now() - 1000,
  role: 'STAFF',
});

let renouvelerJeton: typeof import('../session-refresh').renouvelerJeton;
let doitRenouveler: typeof import('../session-refresh').doitRenouveler;
const appel = vi.fn<(...args: unknown[]) => Promise<Response>>();
const fetchOrigine = globalThis.fetch;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('AUTH_ATTENTE_INITIALE_MS', '1');
  vi.stubEnv('AUTH_ATTENTE_MAX_MS', '5');
  vi.stubEnv('AUTH_ESSAIS_MAX', '3');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  appel.mockReset();
  globalThis.fetch = appel as unknown as typeof fetch;
  ({ renouvelerJeton, doitRenouveler } = await import('../session-refresh'));
});

afterEach(() => {
  globalThis.fetch = fetchOrigine;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('renouvellement de session', () => {
  it('déconnecte sur un 401 : le jeton est vraiment refusé, sans réessayer', async () => {
    appel.mockResolvedValue(reponse(401, { message: 'refusé', extra: {} }));
    const t = await renouvelerJeton(expiree());
    expect(t.error).toBe('RefreshAccessTokenError');
    expect(appel).toHaveBeenCalledTimes(1);
  });

  it('déconnecte sur un 400 qui met en cause le champ refresh', async () => {
    appel.mockResolvedValue(
      reponse(400, {
        message: 'Validation error',
        extra: { fields: { refresh: ['Ce champ est obligatoire.'] } },
      }),
    );
    expect((await renouvelerJeton(expiree())).error).toBe(
      'RefreshAccessTokenError',
    );
  });

  it.each([
    ['400 sans rapport avec le jeton (hôte refusé)', () => reponse(400, {})],
    ['500', () => reponse(500)],
    ['503', () => reponse(503)],
  ])('garde la session sur %s', async (_nom, creer) => {
    appel.mockImplementation(async () => creer());
    const avant = expiree();
    const t = await renouvelerJeton(avant);
    expect(t.error).toBe('RenouvellementIndisponible');
    expect(t.refreshToken).toBe(avant.refreshToken);
    expect(appel).toHaveBeenCalledTimes(3);
  });

  it('garde la session sur une coupure réseau, puis réussit au nouvel essai', async () => {
    appel
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockImplementationOnce(async () => succes());
    const t = await renouvelerJeton(expiree());
    expect(t.error).toBeUndefined();
    expect(t.expiresAt).toBeGreaterThan(Date.now());
    expect(t.role).toBe('STAFF');
  });

  it('respecte Retry-After : aucun nouvel appel avant la fin du délai', async () => {
    appel.mockImplementation(async () =>
      reponse(429, {}, { 'Retry-After': '30' }),
    );
    const t = expiree();
    expect((await renouvelerJeton(t)).error).toBe('RenouvellementIndisponible');
    await renouvelerJeton(t);
    expect(appel).toHaveBeenCalledTimes(1);

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 31_000);
    appel.mockImplementation(async () => succes());
    expect((await renouvelerJeton(t)).error).toBeUndefined();
    expect(appel).toHaveBeenCalledTimes(2);
  });

  it('ne signale aucune erreur tant que le jeton d’accès reste valable', async () => {
    appel.mockResolvedValue(reponse(503));
    const t = await renouvelerJeton({
      ...expiree(),
      expiresAt: Date.now() + 60_000,
    });
    expect(t.error).toBeUndefined();
  });

  it('ne renouvelle qu’une fois pour des demandes simultanées, puis pour un cookie en retard', async () => {
    appel.mockImplementation(async () => succes());
    const t = expiree();
    const [a, b] = await Promise.all([renouvelerJeton(t), renouvelerJeton(t)]);
    // Un onglet qui présente encore l'ancien cookie : son jeton est en liste
    // noire côté API, un second appel serait refusé et le déconnecterait.
    const c = await renouvelerJeton(t);
    expect(appel).toHaveBeenCalledTimes(1);
    expect(b.accessToken).toBe(a.accessToken);
    expect(c.refreshToken).toBe(a.refreshToken);
  });

  it('interrompt un appel sans réponse et garde la session', async () => {
    vi.resetModules();
    vi.stubEnv('AUTH_DELAI_MS', '10');
    ({ renouvelerJeton } = await import('../session-refresh'));
    appel.mockImplementation(() => new Promise(() => undefined));
    expect((await renouvelerJeton(expiree())).error).toBe(
      'RenouvellementIndisponible',
    );
  });

  it('déconnecte quand le jeton de renouvellement est lui-même expiré ou absent', async () => {
    const mort = { ...expiree(), refreshToken: jeton(Date.now() - 1000) };
    expect((await renouvelerJeton(mort)).error).toBe('RefreshAccessTokenError');
    expect(
      (await renouvelerJeton({ ...expiree(), refreshToken: undefined })).error,
    ).toBe('RefreshAccessTokenError');
    expect(appel).not.toHaveBeenCalled();
  });

  it('renouvelle avant l’expiration, selon la marge réglée', () => {
    expect(doitRenouveler({ expiresAt: Date.now() + 60_000 })).toBe(true);
    expect(doitRenouveler({ expiresAt: Date.now() + 30 * 60_000 })).toBe(false);
  });
});

describe('connexion', () => {
  const connecter = async () => {
    const { authOptions } = await import('../auth-options');
    const fournisseur = authOptions.providers[0] as unknown as {
      options: {
        authorize: (c: unknown, r: unknown) => Promise<unknown>;
      };
    };
    return fournisseur.options.authorize(
      { email: 'a@exemple.sn', password: 'x' },
      { headers: {} },
    );
  };

  it('distingue la limite atteinte, la panne et le refus', async () => {
    vi.stubEnv('NEXTAUTH_URL', 'http://localhost:3000');
    vi.stubEnv('NEXTAUTH_SECRET', 'test');
    appel.mockResolvedValueOnce(reponse(429, {}, { 'Retry-After': '42' }));
    await expect(connecter()).rejects.toThrow('LIMITE_ATTEINTE:42');
    appel.mockResolvedValueOnce(reponse(502));
    await expect(connecter()).rejects.toThrow('SERVICE_INDISPONIBLE');
    appel.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(connecter()).rejects.toThrow('SERVICE_INDISPONIBLE');
    appel.mockResolvedValueOnce(reponse(401));
    await expect(connecter()).resolves.toBeNull();
  });

  it("prend le prénom et le nom de la personne, sinon l'adresse e-mail", async () => {
    vi.stubEnv('NEXTAUTH_URL', 'http://localhost:3000');
    vi.stubEnv('NEXTAUTH_SECRET', 'test');
    const entree = {
      user: { id: 1, email: 'a@exemple.sn', role: 'STAFF' },
      access: 'acces',
      refresh: 'suite',
    };
    appel.mockResolvedValueOnce(reponse(200, entree)).mockResolvedValueOnce(
      reponse(200, {
        profile: { first_name: 'Awa', last_name: 'Essai' },
      }),
    );
    await expect(connecter()).resolves.toMatchObject({ name: 'Awa Essai' });
    expect(appel).toHaveBeenLastCalledWith(
      expect.stringContaining('/users/me/'),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer acces' }),
      }),
    );

    appel
      .mockResolvedValueOnce(reponse(200, entree))
      .mockResolvedValueOnce(reponse(500));
    await expect(connecter()).resolves.toMatchObject({ name: 'a@exemple.sn' });
  });
});
