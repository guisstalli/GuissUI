import { renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { env } from '@/config/env';
import { useCleEnvoi } from '@/hooks/use-cle-envoi';
import { server } from '@/testing/mocks/server';

import { posterUneFois } from '../envoi-unique';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('useCleEnvoi', () => {
  it('garde la clé pour un même contenu, la change avec le contenu ou après succès', () => {
    const { result } = renderHook(() => useCleEnvoi());
    const premiere = result.current.clePour({ name: 'Awa' });
    expect(premiere).toMatch(UUID_V4);
    expect(result.current.clePour({ name: 'Awa' })).toBe(premiere);
    const deuxieme = result.current.clePour({ name: 'Awa B.' });
    expect(deuxieme).not.toBe(premiere);
    result.current.oublier();
    expect(result.current.clePour({ name: 'Awa B.' })).not.toBe(deuxieme);
  });
});

describe('posterUneFois', () => {
  const cles: (string | null)[] = [];
  const installer = ({
    creation,
    sonde,
  }: {
    creation: (cle: string | null) => Response;
    sonde: (cle: string | null) => Response;
  }) => {
    cles.length = 0;
    server.use(
      http.post(`${env.API_URL}/essai/`, ({ request }) => {
        const cle = request.headers.get('Idempotency-Key');
        cles.push(cle);
        return creation(cle);
      }),
      http.get(`${env.API_URL}/auth/me/`, ({ request }) =>
        sonde(request.headers.get('Idempotency-Key')),
      ),
    );
  };
  const non = () => HttpResponse.json({}, { status: 401 });

  it('envoie sans clé quand une ancienne API interdit l’en-tête (CORS)', async () => {
    const siCle = (reponse: () => Response) => (cle: string | null) =>
      cle ? HttpResponse.error() : reponse();
    installer({
      creation: siCle(() => HttpResponse.json({ id: 1 })),
      sonde: siCle(non),
    });
    await expect(posterUneFois('/essai/', {}, 'c1')).resolves.toEqual({
      id: 1,
    });
    expect(cles).toEqual(['c1', null]);
  });

  it('ne renvoie JAMAIS sans clé sur une vraie coupure', async () => {
    for (const sonde of [non, () => HttpResponse.error()]) {
      installer({ creation: () => HttpResponse.error(), sonde });
      await expect(posterUneFois('/essai/', {}, 'c1')).rejects.toThrow();
      expect(cles).toEqual(['c1']);
    }
  });
});
