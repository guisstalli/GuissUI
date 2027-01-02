import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const SITE = 'https://site.guisstalli.com';

const session = vi.hoisted(() => ({ role: undefined as string | undefined }));

/** Le jeton chiffré ne se fabrique pas sous jsdom : on donne le rôle tout lu. */
vi.mock('next-auth/middleware', async (importOriginal) => {
  const { withAuth } =
    await importOriginal<typeof import('next-auth/middleware')>();
  return {
    withAuth: (suite: (req: NextRequest) => unknown, options: never) => {
      const sansSession = withAuth(suite as never, options) as unknown as (
        req: NextRequest,
      ) => unknown;
      return (req: NextRequest) =>
        session.role
          ? suite(
              Object.assign(req, {
                nextauth: { token: { role: session.role } },
              }),
            )
          : sansSession(req);
    },
  };
});

async function demander(hote: string, chemin = '/', role?: string) {
  session.role = role;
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

  test.each([
    ['DOCTEUR', '/', '/tableau-de-bord'],
    ['SUPERUSER', '/', '/administration'],
    ['TECHNICIEN', '/', '/ma-journee'],
    ['DATA_ENTRY', '/', '/ma-journee'],
    // Un ancien favori ne doit pas ouvrir un écran qui n'est plus le leur.
    ['TECHNICIEN', '/tableau-de-bord', '/ma-journee'],
    ['DATA_ENTRY', '/tableau-de-bord', '/ma-journee'],
    ['ADMIN', '/', '/administration'],
    ['ADMIN', '/patients', '/administration'],
    ['DATA_ENTRY', '/facturation', '/unauthorized?droit=billing.view'],
    ['AUTRE', '/patients', '/unauthorized'],
  ])('%s sur %s est envoyé vers %s', async (role, chemin, vers) => {
    expect((await demander('app.guisstalli.com', chemin, role)).vers).toBe(
      `https://app.guisstalli.com${vers}`,
    );
  });

  test.each([
    ['ADMIN', '/profil'],
    ['DATA_ENTRY', '/patients'],
    ['TECHNICIEN', '/gestion/rendez-vous'],
    ['DOCTEUR', '/tableau-de-bord'],
    ['STAFF', '/tableau-de-bord'],
    ['SUPERUSER', '/tableau-de-bord'],
  ])('%s ouvre %s', async (role, chemin) => {
    expect(
      (await demander('app.guisstalli.com', chemin, role)).vers,
    ).toBeNull();
  });
});
