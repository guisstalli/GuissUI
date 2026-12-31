import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const SITE = 'https://site.guisstalli.com';

async function demander(hote: string, chemin = '/') {
  vi.resetModules();
  const { default: middleware } = await import('../middleware');
  const requete = new NextRequest(`https://${hote}${chemin}`, {
    headers: { host: hote },
  });
  const reponse = await middleware(requete);
  return {
    statut: reponse?.status,
    vers: reponse?.headers.get('location') ?? null,
  };
}

describe('middleware', () => {
  beforeEach(() => {
    vi.stubEnv('NEXTAUTH_URL', 'https://app.guisstalli.com');
    vi.stubEnv('NEXTAUTH_SECRET', 'secret-de-test');
    vi.stubEnv('NEXT_PUBLIC_URL', 'https://app.guisstalli.com');
    vi.stubEnv('NEXT_PUBLIC_SITE_PUBLIC_URL', SITE);
  });
  afterEach(() => vi.unstubAllEnvs());

  test('la racine du domaine mène au site public, sans connexion', async () => {
    // Temporaire : le navigateur ne doit pas retenir ce renvoi.
    expect(await demander('guisstalli.com')).toEqual({
      statut: 307,
      vers: `${SITE}/`,
    });
  });

  test('sans site public, la racine mène à la prise de rendez-vous', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_PUBLIC_URL', '');
    expect((await demander('guisstalli.com')).vers).toBe(
      'https://app.guisstalli.com/public/rendez-vous',
    );
  });

  test.each([
    ['app.guisstalli.com', '/'],
    ['guisstalli.com', '/patients'],
  ])('%s%s demande toujours une connexion', async (hote, chemin) => {
    expect((await demander(hote, chemin)).vers).toContain('/auth/login');
  });
});
