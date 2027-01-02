import { http, HttpResponse, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  analyticsHandlers,
  mockAnalyticsGlaucoma,
  mockAnalyticsOverview,
  mockAnalyticsTimeline,
  mockAnalyticsVisualAcuity,
} from '@/testing/mocks/handlers/analytics';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import AnalyticsPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));

const api = (chemin: string) => `${env.API_URL}${chemin}`;
/** Adresses demandées à l'API, dans l'ordre. */
let demandes: URL[] = [];
const derniere = (theme: string) =>
  demandes.filter(({ pathname }) => pathname.endsWith(`/${theme}/`)).at(-1)
    ?.searchParams;

const repondre = (theme: string, corps: JsonBodyType) =>
  server.use(
    http.get(api(`/analytics/${theme}/`), ({ request }) => {
      demandes.push(new URL(request.url));
      return HttpResponse.json(corps);
    }),
  );

function ouvrir(adresse = '/analytics', role: Role = 'DOCTEUR') {
  seConnecter(role);
  allerVers(adresse);
  return rendrePage(<AnalyticsPage />);
}
const carte = (nom: string) => screen.findByRole('region', { name: nom });

beforeEach(() => {
  demandes = [];
  server.events.removeAllListeners();
  server.events.on('request:start', ({ request }) => {
    demandes.push(new URL(request.url));
  });
  server.use(
    ...analyticsHandlers,
    http.get(api('/clinic/settings/'), () =>
      HttpResponse.json({ min_display_n: 10 }),
    ),
    http.get(api('/depistage/sites/active/'), () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [{ id: 7, libelle: 'Site Alpha', code: 'A', is_active: true }],
      }),
    ),
  );
  vi.setSystemTime(new Date('2026-10-26T11:00:00Z'));
  return () => {
    vi.useRealTimers();
    server.events.removeAllListeners();
  };
});

describe('Accès', () => {
  test.each(['DOCTEUR', 'SUPERUSER'] as const)(
    '%s : sept onglets',
    async (role) => {
      ouvrir('/analytics', role);
      expect(await screen.findAllByRole('tab')).toHaveLength(7);
      expect(
        screen.getByRole('tab', { name: "Vue d'ensemble", selected: true }),
      ).toBeVisible();
    },
  );

  test.each(['STAFF', 'TECHNICIEN', 'DATA_ENTRY', 'ADMIN'] as const)(
    '%s : refusé, aucun chiffre demandé',
    async (role) => {
      ouvrir('/analytics', role);
      expect(
        await screen.findByText("Vous n'avez pas accès à cette page"),
      ).toBeVisible();
      expect(
        demandes.filter(({ pathname }) => pathname.startsWith('/analytics')),
      ).toEqual([]);
    },
  );
});

describe('Chargement par onglet et filtres', () => {
  test("n'appelle que les thèmes de l'onglet ouvert", async () => {
    const user = ouvrir();
    await carte('Examens par public');
    expect(derniere('visual-acuity')).toBeUndefined();

    await user.click(screen.getByRole('tab', { name: 'Acuité et réfraction' }));
    await carte('Acuité du meilleur œil, lunettes portées');
    expect(derniere('visual-acuity')?.get('unite')).toBe('examen');
    expect(routeur.replace).toHaveBeenLastCalledWith(
      '/analytics?onglet=acuite',
      { scroll: false },
    );
    expect(derniere('pediatric')).toBeUndefined();
  });

  test('par défaut : quatre semaines, tous les sites, hors conducteurs', async () => {
    ouvrir();
    await carte('Examens par public');
    const requete = derniere('overview');
    expect(requete?.get('date_start')).toBe('2026-09-29');
    expect(requete?.get('date_end')).toBe('2026-10-26');
    expect(requete?.get('driver_scope')).toBe('exclude');
    expect(requete?.has('site_id')).toBe(false);
  });

  test("chaque choix s'applique tout de suite et reste dans l'adresse", async () => {
    const user = ouvrir();
    await screen.findByRole('option', { name: 'Site Alpha' });
    await user.selectOptions(screen.getByLabelText('Site'), 'Site Alpha');
    await user.selectOptions(
      screen.getByLabelText('Période'),
      '3 derniers mois',
    );
    await user.selectOptions(screen.getByLabelText('Public'), 'Conducteurs');
    await user.click(screen.getByRole('button', { name: 'Plus de filtres' }));
    await user.selectOptions(screen.getByLabelText('Sexe'), 'Femmes');
    await user.selectOptions(screen.getByLabelText('Âge'), '60 ans et plus');

    await waitFor(() => expect(derniere('overview')?.get('sex')).toBe('F'));
    await waitFor(() =>
      expect(derniere('overview')?.get('age_band')).toBe('60+'),
    );
    const requete = derniere('overview');
    expect(requete?.getAll('site_id')).toEqual(['7']);
    expect(requete?.get('date_start')).toBe('2026-08-01');
    expect(requete?.get('driver_scope')).toBe('only');

    await user.click(screen.getByRole('button', { name: 'Moins de filtres' }));
    expect(routeur.replace).toHaveBeenLastCalledWith(
      '/analytics?site=7&periode=3-mois&public=conducteurs',
      { scroll: false },
    );
  });

  test('un échec se dit, sans zéro, et se réessaie', async () => {
    server.use(
      http.get(
        api('/analytics/overview/'),
        () => HttpResponse.json({}, { status: 500 }),
        { once: true },
      ),
    );
    const user = ouvrir();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Les chiffres n'ont pas pu être chargés. Ce n'est pas un zéro.",
    );
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await carte('Examens par public')).toBeVisible();
  });
});

describe("Vue d'ensemble", () => {
  test('trois publics, comptés en deux lectures, avec les petits nombres masqués', async () => {
    server.use(
      http.get(api('/analytics/timeline/'), ({ request }) =>
        HttpResponse.json({
          ...mockAnalyticsTimeline,
          timeline:
            new URL(request.url).searchParams.get('driver_scope') === 'only'
              ? [
                  {
                    date: '2026-10-26',
                    child_examens: 0,
                    adult_examens: 14,
                    total_examens: 14,
                  },
                ]
              : [
                  {
                    date: '2026-09-29',
                    child_examens: 3,
                    adult_examens: 20,
                    total_examens: 23,
                  },
                  {
                    date: '2026-10-26',
                    child_examens: 17,
                    adult_examens: 30,
                    total_examens: 47,
                  },
                ],
        }),
      ),
    );
    ouvrir('/analytics?public=tous');

    const evolution = await carte('Examens par tranche de 7 jours');
    const lignes = within(evolution).getAllByRole('row', { hidden: true });
    expect(lignes[0]).toHaveTextContent(
      'PériodeAdultes (hors conducteurs)EnfantsConducteurs',
    );
    expect(lignes[1]).toHaveTextContent('29 septembre au 5 octobre20< 100');
    expect(lignes[4]).toHaveTextContent('20 au 26 octobre301714');

    const publics = await carte('Examens par public');
    expect(publics).toHaveTextContent('Effectif 84 examens');
    expect(publics).toHaveTextContent('Part des enfants24 %');
  });

  test('un anneau dont une part est masquée n’est pas dessiné', async () => {
    repondre('overview', {
      ...mockAnalyticsOverview,
      population: {
        ...mockAnalyticsOverview.population,
        sex_distribution: { F: 40, H: 4 },
      },
    });
    ouvrir();
    expect(await carte('Répartition par sexe')).toHaveTextContent(
      'Pas assez de mesures par classe (moins de 10).',
    );
  });

  test('« Glaucome suspect » ouvre son onglet', async () => {
    const user = ouvrir();
    await user.click(
      await screen.findByRole('button', { name: /55 sur 293.*Glaucome/ }),
    );
    expect(
      screen.getByRole('tab', { name: 'Glaucome', selected: true }),
    ).toBeVisible();
  });
});

describe('Acuité et réfraction', () => {
  test('classes déduites des seuils de l’API, l’effectif à côté', async () => {
    ouvrir('/analytics?onglet=acuite');
    const acuite = await carte('Acuité du meilleur œil, lunettes portées');
    expect(acuite).toHaveTextContent('Effectif 300 examens');
    const valeurs = within(acuite)
      .getAllByRole('row', { hidden: true })
      .map((ligne) => ligne.textContent);
    expect(valeurs.slice(1)).toEqual([
      '10/10120',
      '5 à 9/10120',
      '3 à 4/1039',
      'Moins de 3/1021',
    ]);
    expect(acuite).toHaveTextContent('7,6/10 sur 285 examens');
    expect(await carte("Gravité de l'amétropie, par œil")).toHaveTextContent(
      '< 10 sur 150 yeux myopes',
    );
  });

  test('sous dix mesures : ni part, ni moyenne', async () => {
    repondre('visual-acuity', {
      ...mockAnalyticsVisualAcuity,
      kpis: { ...mockAnalyticsVisualAcuity.kpis, sample_size: 6 },
    });
    ouvrir('/analytics?onglet=acuite');
    const acuite = await carte('Acuité du meilleur œil, lunettes portées');
    expect(acuite).toHaveTextContent('Effectif < 10 examens');
    expect(acuite).toHaveTextContent('Pas assez de mesures (moins de 10).');
    expect(acuite).not.toHaveTextContent('7,6/10');
  });
});

describe('Glaucome', () => {
  test('croise les deux mesures aux seuils en vigueur', async () => {
    ouvrir('/analytics?onglet=glaucome');
    const croisement = await carte('Tension et rapport C/D, sur le même œil');
    const lignes = within(croisement)
      .getAllByRole('row', { hidden: true })
      .map((ligne) => ligne.textContent);
    expect(lignes).toEqual([
      'Rapport C/D21 mmHg ou moinsPlus de 21 mmHg',
      'C/D 0,4 et plus3012',
      'C/D sous 0,420025',
    ]);
    expect(screen.getByText("C/D ≥ 0,4 sur l'un des yeux")).toBeVisible();
    expect(screen.getByText(/épaisseur moyenne 541 µm/)).toBeVisible();
  });

  test("à la limite de l'API, dit que l'échantillon est partiel", async () => {
    repondre('glaucoma', {
      ...mockAnalyticsGlaucoma,
      scatter_to_cd: Array.from({ length: 500 }, () => ({ to: 14, cd: 0.2 })),
    });
    ouvrir('/analytics?onglet=glaucome');
    expect(
      await carte('Tension et rapport C/D, sur le même œil'),
    ).toHaveTextContent(
      /Échantillon partiel : les 500 premiers yeux seulement/,
    );
  });

  test("enfants : la tension n'est pas publiée", async () => {
    ouvrir('/analytics?onglet=glaucome&public=enfants');
    expect(await carte('Tension oculaire, par œil')).toHaveTextContent(
      "Tension non publiée chez l'enfant (rarement mesurée).",
    );
    expect(screen.getByText("non publiée chez l'enfant")).toBeVisible();
  });
});

describe('Autres onglets', () => {
  test('enfants : résultats saisis, et ce que l’API masque', async () => {
    repondre('overview', {
      ...mockAnalyticsOverview,
      population: {
        ...mockAnalyticsOverview.population,
        patients_examined: 92,
        examens_total: 96,
      },
    });
    ouvrir('/analytics?onglet=enfants');
    const lang = await carte('Lang II');
    expect(
      within(lang)
        .getAllByRole('row', { hidden: true })
        .map((ligne) => ligne.textContent),
    ).toEqual(['RésultatExamens', 'Réussi46', 'Échoué12', 'Non renseigné38']);
    const cover = await carte('Cover test');
    expect(cover).toHaveTextContent('De loin · orthotropie40');
    expect(cover).toHaveTextContent('De près · orthotropie< 10');
    expect(derniere('overview')?.get('exam_type')).toBe('child');
  });

  test('enfants et conducteurs : rien si le public les exclut', async () => {
    const user = ouvrir('/analytics?onglet=enfants&public=adultes');
    expect(
      await screen.findByText('Aucun enfant dans ce public.'),
    ).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Conducteurs' }));
    expect(screen.getByText('Aucun conducteur dans ce public.')).toBeVisible();
  });

  test('conducteurs : montrés même quand le public par défaut les exclut', async () => {
    ouvrir('/analytics?onglet=conducteurs');
    const sites = await carte('Examens de conducteurs, par site');
    expect(derniere('sites')?.get('driver_scope')).toBe('only');
    expect(sites).toHaveTextContent('Sans site< 10');
    expect(sites).toHaveTextContent(
      '7,3 % de champ déficitaire sur 41 conducteurs',
    );
    expect(screen.getByText('sur 41')).toBeVisible();
    expect(
      within(sites).getByRole('link', { name: 'Voir les examens' }),
    ).toHaveAttribute('href', '/exams?type=conducteur');
  });

  test('diagnostics : validés seulement, liste complète en tableau', async () => {
    ouvrir('/analytics?onglet=diagnostics');
    const diagnostics = await carte('Diagnostics les plus fréquents');
    expect(diagnostics).toHaveTextContent('GLAUCOME< 10');
    expect(
      screen.getByText(/conclusions validées seulement · 22 à valider/),
    ).toBeVisible();
    expect(await carte('Lésions en biomicroscopie')).toHaveTextContent(
      'Cristallin : cataracte38 sur 24860 sur 490',
    );
    expect(await carte('Antécédents')).toHaveTextContent('Familial27 sur 98');
  });

  test('sites : enfants à part, « Sans site » nommé', async () => {
    server.use(
      http.get(api('/analytics/sites/'), ({ request }) =>
        HttpResponse.json({
          sites:
            new URL(request.url).searchParams.get('exam_type') === 'child'
              ? [{ site_id: 1, site_libelle: 'Site Alpha', examens_total: 48 }]
              : [
                  {
                    site_id: 1,
                    site_libelle: 'Site Alpha',
                    examens_total: 150,
                    av_mean: 7.8,
                    av_sample_size: 144,
                  },
                  {
                    site_id: null,
                    site_libelle: 'Unknown',
                    examens_total: 2,
                    av_mean: null,
                    av_sample_size: 0,
                  },
                ],
        }),
      ),
    );
    ouvrir('/analytics?onglet=sites');
    const synthese = await carte('Tableau de synthèse');
    const lignes = within(synthese).getAllByRole('row');
    expect(lignes[1]).toHaveTextContent('Site Alpha150487,8/10 · 144 ex.');
    expect(lignes[2]).toHaveTextContent('Sans site< 100< 10');
  });
});
