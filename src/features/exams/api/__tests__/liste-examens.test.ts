import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import {
  type DebutPage,
  type ExamenListe,
  fusionner,
  getListeExamens,
} from '../liste-examens';

const examen = (id: number, heure: number): ExamenListe => ({
  id,
  numero_examen: `EX-${id}`,
  patient: id,
  patient_name: `Patient ${id}`,
  site: null,
  site_libelle: null,
  created: new Date(Date.UTC(2026, 5, 1, heure)).toISOString(),
  type: 'adulte',
  termine: false,
});

describe('fusionner', () => {
  test('parcourt deux flux page après page, sans trou ni doublon', () => {
    const a = [9, 7, 6, 1].map((h) => examen(h, h));
    const b = [8, 5, 4, 3, 2].map((h) => examen(h, h));
    const vus: number[] = [];
    let debut: DebutPage = {};
    for (let page = 0; page < 3; page += 1) {
      const lot = fusionner(
        [
          { cle: 'a', examens: a.slice(debut.a ?? 0, (debut.a ?? 0) + 4) },
          { cle: 'b', examens: b.slice(debut.b ?? 0, (debut.b ?? 0) + 4) },
        ],
        debut,
        4,
      );
      vus.push(...lot.examens.map(({ id }) => id));
      debut = lot.suivante;
    }
    expect(vus).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  test('compare des instants, pas des textes : les fuseaux peuvent différer', () => {
    const { examens } = fusionner(
      [
        {
          cle: 'a',
          examens: [{ ...examen(1, 0), created: '2026-06-01T10:30:00+02:00' }],
        },
        {
          cle: 'b',
          examens: [{ ...examen(2, 0), created: '2026-06-01T09:00:00Z' }],
        },
      ],
      {},
      2,
    );
    expect(examens.map(({ id }) => id)).toEqual([2, 1]);
  });
});

describe('getListeExamens', () => {
  const servir = (panne = false) => {
    const demandes: string[] = [];
    const repondre =
      (route: string) =>
      ({ request }: { request: Request }) => {
        const params = new URL(request.url).searchParams;
        demandes.push(`${route}?${params}`);
        if (panne && route === 'enfants') {
          return new HttpResponse(null, { status: 500 });
        }
        return HttpResponse.json({
          count: params.get('is_completed') === 'true' ? 3 : 1,
          results: [{ ...examen(1, 1), patient_name: route }],
        });
      };
    server.use(
      http.get(
        `${env.API_URL}/depistage/examens/adultes/`,
        repondre('adultes'),
      ),
      http.get(
        `${env.API_URL}/depistage/examens/enfants/`,
        repondre('enfants'),
      ),
    );
    return demandes;
  };

  test('compte les deux états, même quand un seul est montré', async () => {
    const demandes = servir();
    const page = await getListeExamens(
      { type: 'enfant', termine: true, depuis: '2026-05-01' },
      {},
      12,
    );
    expect(page).toMatchObject({ enCours: 1, termines: 3 });
    expect(page.examens).toEqual([
      expect.objectContaining({ type: 'enfant', termine: true }),
    ]);
    expect(demandes.sort()).toEqual([
      'enfants?is_completed=false&created_after=2026-05-01&limit=1&offset=0',
      'enfants?is_completed=true&created_after=2026-05-01&limit=12&offset=0',
    ]);
  });

  test('un flux en échec fait échouer la page entière', async () => {
    servir(true);
    await expect(getListeExamens({}, {}, 12)).rejects.toBeTruthy();
  });
});
