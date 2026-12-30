import { redirect } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

vi.mock('next/navigation', () => ({
  redirect: vi.fn((adresse: string) => {
    throw new Error(`redirection ${adresse}`);
  }),
}));

async function ouvrir(passees?: string) {
  vi.resetModules();
  const { default: JourneesPage } = await import('../page');
  return JourneesPage({ searchParams: { passees } });
}

describe('liste publique des journées', () => {
  beforeEach(() => {
    vi.mocked(redirect).mockClear();
  });
  afterEach(() => vi.unstubAllEnvs());

  test.each([
    [undefined, 'https://site.exemple.test/fr/journees'],
    ['1', 'https://site.exemple.test/fr/journees#passees'],
  ])('passees=%s renvoie vers %s', async (passees, adresse) => {
    await expect(ouvrir(passees)).rejects.toThrow(`redirection ${adresse}`);
  });

  test('sans site public, le dit et propose un rendez-vous', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_PUBLIC_URL', '');
    rtlRender(await ouvrir());
    expect(redirect).not.toHaveBeenCalled();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Journées de dépistage' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Prendre rendez-vous' }),
    ).toHaveAttribute('href', '/public/rendez-vous');
  });
});
