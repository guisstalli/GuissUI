import { env } from '@/config/env';

import {
  cleBrouillon,
  ecrireBrouillon,
  effacerTousLesBrouillons,
  lireBrouillon,
  purgerBrouillons,
  purgerBrouillonsPerimes,
} from '../brouillons-examen';

const IDENTITE = { type: 'adulte', examenId: 10, utilisateurId: '7' } as const;
const BLOCS = { ocularTension: { od: { valeur: 18, base: 14 } } };
const MINUTE = 60_000;

beforeEach(() => window.sessionStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('brouillons d’examen', () => {
  it('se relit, par examen et par utilisateur', () => {
    ecrireBrouillon(IDENTITE, BLOCS);
    expect(lireBrouillon(IDENTITE)?.blocs).toEqual(BLOCS);
    expect(lireBrouillon({ ...IDENTITE, utilisateurId: '8' })).toBeNull();
    expect(lireBrouillon({ ...IDENTITE, examenId: 11 })).toBeNull();
    expect(lireBrouillon({ ...IDENTITE, type: 'enfant' })).toBeNull();
  });

  it('expire à la durée réglée', () => {
    vi.useFakeTimers();
    ecrireBrouillon(IDENTITE, BLOCS);
    vi.advanceTimersByTime(env.BROUILLON_EXAMEN_DUREE_MINUTES * MINUTE + 1);
    expect(lireBrouillon(IDENTITE)).toBeNull();
    // Donnée de santé : retirée du poste, pas seulement ignorée.
    expect(window.sessionStorage).toHaveLength(0);
  });

  it('la purge des périmés marche sans utilisateur connecté', () => {
    vi.useFakeTimers();
    ecrireBrouillon(IDENTITE, BLOCS);
    vi.advanceTimersByTime(env.BROUILLON_EXAMEN_DUREE_MINUTES * MINUTE + 1);
    ecrireBrouillon({ ...IDENTITE, examenId: 11 }, BLOCS);
    purgerBrouillonsPerimes();
    expect(Object.keys(window.sessionStorage)).toEqual([
      cleBrouillon({ ...IDENTITE, examenId: 11 }),
    ]);
  });

  it('la purge retire les périmés et ceux d’un autre compte, pas le reste', () => {
    ecrireBrouillon(IDENTITE, BLOCS);
    ecrireBrouillon({ ...IDENTITE, utilisateurId: '8' }, BLOCS);
    window.sessionStorage.setItem('autre', '1');
    purgerBrouillons('7');
    expect(Object.keys(window.sessionStorage).sort()).toEqual([
      'autre',
      cleBrouillon(IDENTITE),
    ]);
    effacerTousLesBrouillons();
    expect(Object.keys(window.sessionStorage)).toEqual(['autre']);
  });

  it('un contenu illisible est ignoré', () => {
    window.sessionStorage.setItem(cleBrouillon(IDENTITE), '{cassé');
    expect(lireBrouillon(IDENTITE)).toBeNull();
  });

  it('un stockage plein ne bloque pas la saisie', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('plein', 'QuotaExceededError');
    });
    expect(() => ecrireBrouillon(IDENTITE, BLOCS)).not.toThrow();
  });
});

describe('durée du brouillon : réglage', () => {
  it.each([
    [undefined, 240],
    ['', 240],
    ['30', 30],
    ['0', 0],
  ])(
    'NEXT_PUBLIC_BROUILLON_EXAMEN_DUREE_MINUTES=%j → %d',
    async (v, attendu) => {
      vi.resetModules();
      if (v !== undefined) {
        vi.stubEnv('NEXT_PUBLIC_BROUILLON_EXAMEN_DUREE_MINUTES', v);
      }
      const { env: relu } = await import('@/config/env');
      expect(relu.BROUILLON_EXAMEN_DUREE_MINUTES).toBe(attendu);
      vi.unstubAllEnvs();
    },
  );

  it('0 désactive les brouillons', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_BROUILLON_EXAMEN_DUREE_MINUTES', '0');
    const brouillons = await import('../brouillons-examen');
    brouillons.ecrireBrouillon(IDENTITE, BLOCS);
    expect(window.sessionStorage).toHaveLength(0);
    vi.unstubAllEnvs();
  });
});
