import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

import { AOrienter } from '../a-orienter';
import { RelecturesSuggerees } from '../relectures-suggerees';

const REUNION = `${env.API_URL}/analytics/relecture/reunion/`;
const ORIENTER = `${env.API_URL}/analytics/a-orienter/`;

const reunion = {
  liste: 'reunion',
  total: 3,
  examens: [
    {
      type_examen: 'adulte',
      examen_id: 11,
      patient_id: 1,
      listes: ['glaucome_haut_risque', 'ametropie_forte'],
    },
    {
      type_examen: 'enfant',
      examen_id: 12,
      patient_id: 2,
      listes: ['ametropie_forte'],
      sans_cycloplegie: true,
    },
    {
      type_examen: 'enfant',
      examen_id: 13,
      patient_id: 3,
      listes: ['reflet_anormal_incomplet'],
      manque: ['lateralite'],
    },
  ],
};

const personne = (surcharge: Record<string, unknown>) => ({
  type_examen: 'adulte',
  examen_id: 21,
  patient_id: 5,
  site: 'Site A',
  date_examen: '2026-12-20',
  acuite_meilleur_oeil: 2,
  stade: null,
  stade_non_renseigne: false,
  ...surcharge,
});

const afficher = (contenu: React.ReactElement) =>
  rtlRender(contenu, { wrapper: QueryWrapper });

describe('Relectures suggérées', () => {
  test('un examen une seule fois, avec ses listes et ce qui reste à vérifier', async () => {
    const debuts: (string | null)[] = [];
    server.use(
      http.get(REUNION, ({ request }) => {
        debuts.push(new URL(request.url).searchParams.get('date_debut'));
        return HttpResponse.json(reunion);
      }),
    );
    afficher(<RelecturesSuggerees liste={null} onListeChange={vi.fn()} />);

    const adulte = await screen.findByRole('link', { name: /Dossier n° 1/ });
    expect(adulte).toHaveAttribute('href', '/exams/adult/11');
    expect(adulte).toHaveTextContent('Haut risque de glaucome');
    expect(adulte).toHaveTextContent('Amétropie forte');
    expect(
      screen.getByRole('link', { name: /Dossier n° 2/ }),
    ).toHaveTextContent('Sans cycloplégie : à vérifier');
    expect(
      screen.getByRole('link', { name: /Dossier n° 3/ }),
    ).toHaveTextContent('Manque : latéralité');
    expect(
      screen.getByText('le diagnostic reste celui du médecin'),
    ).toBeVisible();
    // Jamais tout l'historique : quatre semaines, aujourd'hui compris.
    expect(debuts).toEqual([plusJours(aujourdhui(), -27)]);
  });

  test('chaque liste porte son compte, et le choix remonte à la page', async () => {
    server.use(http.get(REUNION, () => HttpResponse.json(reunion)));
    const onListeChange = vi.fn();
    const user = userEvent.setup();
    afficher(
      <RelecturesSuggerees
        liste="ametropie_forte"
        onListeChange={onListeChange}
      />,
    );

    await screen.findByRole('link', { name: /Dossier n° 1/ });
    const filtres = within(
      screen.getByRole('group', { name: 'Listes de relectures suggérées' }),
    );
    expect(filtres.getByRole('button', { name: 'Toutes 3' })).toBeVisible();
    expect(
      filtres.getByRole('button', { name: 'Amétropie forte 2', pressed: true }),
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: /Dossier n° 3/ }),
    ).not.toBeInTheDocument();

    await user.click(filtres.getByRole('button', { name: /^Toutes/ }));
    expect(onListeChange).toHaveBeenCalledWith(null);
  });

  test('un échec ne se lit pas comme une liste vide', async () => {
    server.use(http.get(REUNION, () => HttpResponse.json({}, { status: 500 })));
    afficher(<RelecturesSuggerees liste={null} onListeChange={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Ce n'est pas une liste vide",
    );
    expect(screen.queryByText(/Aucune relecture/)).not.toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  test('sans examen, le dit avec la période', async () => {
    server.use(
      http.get(REUNION, () => HttpResponse.json({ total: 0, examens: [] })),
    );
    afficher(<RelecturesSuggerees liste={null} onListeChange={vi.fn()} />);

    expect(
      await screen.findByText(
        'Aucune relecture suggérée sur les 4 dernières semaines.',
      ),
    ).toBeVisible();
  });
});

describe('À orienter', () => {
  test('montre le meilleur œil, et un 0 sans stade en rouge', async () => {
    server.use(
      http.get(ORIENTER, () =>
        HttpResponse.json({
          count: 3,
          seuil_dixiemes: 3,
          results: [
            personne({
              patient_id: 6,
              acuite_meilleur_oeil: 0,
              stade_non_renseigne: true,
            }),
            personne({
              patient_id: 7,
              type_examen: 'enfant',
              examen_id: 22,
              acuite_meilleur_oeil: 0,
              stade: 'cld',
            }),
            personne({ patient_id: 5 }),
          ],
        }),
      ),
    );
    afficher(<AOrienter />);

    const sansStade = await screen.findByRole('link', { name: /Dossier n° 6/ });
    expect(sansStade).toHaveTextContent('Stade non renseigné');
    const enfant = screen.getByRole('link', { name: /Dossier n° 7/ });
    expect(enfant).toHaveAttribute('href', '/exams/child/22');
    expect(enfant).toHaveTextContent('Meilleur œil : 0 · compte les doigts');
    expect(
      screen.getByRole('link', { name: /Dossier n° 5/ }),
    ).toHaveTextContent('Site A · 20/12/2026Meilleur œil : 2/10');
    expect(screen.getByText(/meilleur œil sous 3\/10/)).toBeVisible();
    // L'API compte des personnes, et rien n'est décidé sur le délai.
    expect(screen.getByText('Personnes')).toBeVisible();
    expect(screen.getByText('pas encore décidés')).toBeVisible();
  });

  test('dit combien de personnes ne sont pas affichées', async () => {
    server.use(
      http.get(ORIENTER, () =>
        HttpResponse.json({
          count: 201,
          seuil_dixiemes: 3,
          results: [personne({})],
        }),
      ),
    );
    afficher(<AOrienter />);

    expect(
      await screen.findByText(
        '200 autres personnes ne sont pas affichées ici.',
      ),
    ).toBeVisible();
  });

  test('un échec est annoncé et se réessaie', async () => {
    server.use(
      http.get(ORIENTER, () => HttpResponse.json({}, { status: 500 }), {
        once: true,
      }),
      http.get(ORIENTER, () =>
        HttpResponse.json({ count: 0, seuil_dixiemes: 3, results: [] }),
      ),
    );
    const user = userEvent.setup();
    afficher(<AOrienter />);

    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await waitFor(() =>
      expect(screen.getByText(/Aucune personne à orienter/)).toBeVisible(),
    );
  });
});
