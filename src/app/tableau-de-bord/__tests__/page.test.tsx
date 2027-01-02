import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import {
  dashboardHandlers,
  mockDashboard,
} from '@/testing/mocks/handlers/dashboard';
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

import DashboardPage from '../page';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    info,
    theme = true,
    soleil = false,
  }: {
    children: React.ReactNode;
    title: string;
    info?: string;
    theme?: boolean;
    soleil?: boolean;
  }) => (
    <>
      <header>
        <h1>{title}</h1>
        {info}
      </header>
      {theme && <p>Bouton du thème</p>}
      {soleil && <p>Bouton plein soleil</p>}
      {children}
    </>
  ),
}));

const utilisateur = vi.hoisted(() => ({ role: 'DOCTEUR' as string }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: {
      name: 'Dr Test Exemple',
      email: 'test@exemple.sn',
      role: utilisateur.role,
    },
  }),
}));

const CAPACITES: Record<string, string[]> = {
  DOCTEUR: ['patients.read', 'quality.arbitrate', 'billing.view'],
  SUPERUSER: [],
  STAFF: ['patients.read', 'billing.view'],
};

const examen = (surcharge: Record<string, unknown>) => ({
  type_examen: 'adulte',
  examen_id: 1,
  numero_examen: 'EX-1',
  patient_id: 1,
  patient_nom: 'DIOP',
  patient_prenom: 'Awa',
  site_id: 1,
  site_nom: 'Site A',
  date: aujourdhui(),
  motifs: ['sans_conclusion'],
  ...surcharge,
});

const rdv = (surcharge: Record<string, unknown>) => ({
  id: 1,
  numero_rdv: 'RDV-1',
  date: aujourdhui(),
  heure_debut: '00:00:00',
  heure_fin: '00:30:00',
  patient_nom: 'NDIAYE',
  patient_prenom: 'Omar',
  motif: 'Champ visuel',
  statut: 'present',
  ...surcharge,
});

const page = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Réponses de tous les blocs. Rend la liste des adresses appelées. */
function servir(role: string) {
  utilisateur.role = role;
  const appels: string[] = [];
  const repondre = (chemin: string, corps: unknown) =>
    http.get(`${env.API_URL}${chemin}`, ({ request }) => {
      const url = new URL(request.url);
      appels.push(url.pathname.replace(/^.*\/v1/, '') + url.search);
      return HttpResponse.json(corps as object);
    });
  server.use(
    ...dashboardHandlers,
    repondre('/users/me/capabilities/', {
      capabilities: CAPACITES[role],
      is_superuser: role === 'SUPERUSER',
    }),
    repondre('/clinic/settings/', { min_display_n: 10 }),
    repondre(
      '/analytics/a-relire/',
      page([
        examen({}),
        examen({
          examen_id: 2,
          type_examen: 'enfant',
          patient_nom: 'FALL',
          date: plusJours(aujourdhui(), -12),
        }),
      ]),
    ),
    repondre('/analytics/overview/', {
      a_relire: {
        total: 6,
        par_motif: {
          sans_conclusion: 2,
          drapeau_rouge: 3,
          conclusion_a_valider: 1,
        },
      },
    }),
    repondre('/analytics/relecture/reunion/', {
      total: 4,
      examens: [
        {
          type_examen: 'adulte',
          examen_id: 8,
          patient_id: 8,
          listes: ['glaucome_haut_risque'],
        },
      ],
    }),
    repondre('/analytics/a-orienter/', {
      count: 1,
      seuil_dixiemes: 3,
      results: [
        {
          type_examen: 'adulte',
          examen_id: 9,
          patient_id: 9,
          site: 'Site A',
          date_examen: aujourdhui(),
          acuite_meilleur_oeil: 0,
          stade: null,
          stade_non_renseigne: true,
        },
      ],
    }),
    repondre('/analytics/arbitrages/', [{ id: 1 }, { id: 2 }, { id: 3 }]),
    repondre(
      '/rendez-vous/',
      page([
        rdv({ id: 2, heure_debut: '23:59:59', statut: 'en_attente' }),
        rdv({}),
      ]),
    ),
    repondre(
      '/events/',
      page([
        {
          id: 10,
          date_event: aujourdhui(),
          heure_debut: '08:00:00',
          heure_fin: '17:00:00',
          capacite_max: 60,
        },
      ]),
    ),
    repondre('/billing/factures/stats/', { emise: 3, solde_du: '45000.00' }),
    repondre('/depistage/patients/', { ...page([]), count: 38 }),
  );
  return appels;
}

const afficher = () => rtlRender(<DashboardPage />, { wrapper: QueryWrapper });
const lien = (name: RegExp) => screen.findByRole('link', { name });

beforeEach(() => {
  utilisateur.role = 'DOCTEUR';
});

test('l’en-tête porte la date et le nom, sans thème ni plein soleil', () => {
  servir('DOCTEUR');
  afficher();
  expect(screen.getByRole('banner')).toHaveTextContent(
    /Tableau de bord.* \d{4} · Dr Test Exemple/,
  );
  expect(screen.queryByText('Bouton du thème')).not.toBeInTheDocument();
  expect(screen.queryByText('Bouton plein soleil')).not.toBeInTheDocument();
});

describe.each(['DOCTEUR', 'SUPERUSER'])('%s', (role) => {
  test('voit d’abord les examens à lire et conclure, le plus ancien en tête', async () => {
    const appels = servir(role);
    afficher();

    const heros = await lien(/à lire et conclure/);
    expect(heros).toHaveTextContent(
      '2 examens à lire et conclure · 1 depuis plus de 7 jours',
    );
    expect(heros).toHaveAttribute('href', '/a-relire?motif=sans_conclusion');

    const lignes = within(
      screen.getByRole('list', { name: 'Examens à lire et conclure' }),
    ).getAllByRole('link');
    expect(lignes[0]).toHaveTextContent('FALL');
    expect(lignes[0]).toHaveTextContent('plus de 7 jours');
    expect(lignes[0]).toHaveAttribute('href', '/exams/child/2');
    expect(lignes[1]).toHaveTextContent('DIOP Awa');
    expect(lignes[1]).not.toHaveTextContent('plus de 7 jours');
    expect(appels).toContainEqual(
      expect.stringContaining('motif=sans_conclusion'),
    );
  });

  test('lecture limitée : le dit, sans prétendre compter les anciens', async () => {
    servir(role);
    server.use(
      http.get(`${env.API_URL}/analytics/a-relire/`, ({ request }) =>
        HttpResponse.json({
          ...page(
            new URL(request.url).searchParams.get('offset') === '0'
              ? [examen({ date: plusJours(aujourdhui(), -12) })]
              : [],
          ),
          count: 2300,
        }),
      ),
    );
    afficher();

    expect(await lien(/à lire et conclure/)).toHaveTextContent(
      '2300 examens à lire et conclure · au moins 1 depuis plus de 7 jours',
    );
    expect(
      screen.getByText(
        /1 examen lu sur 2300 : de plus anciens peuvent manquer/,
      ),
    ).toBeVisible();
    expect(
      screen.queryByText(/du plus ancien au plus récent/),
    ).not.toBeInTheDocument();
  });

  test('voit les quatre listes de la marge, drapeaux rouges compris', async () => {
    servir(role);
    afficher();

    const aRelire = await lien(/Examens à relire/);
    expect(aRelire).toHaveTextContent(
      'dont drapeaux rouges jamais ouverts 3 · conclusions à valider 1',
    );
    expect(aRelire).toHaveAttribute('href', '/a-relire#examens');
    expect(await lien(/Relectures suggérées/)).toHaveTextContent(
      'haut risque de glaucome 1',
    );
    expect(await lien(/À orienter/)).toHaveTextContent('dont 1 sans stade');
    const arbitrer = await lien(/Valeurs à arbitrer/);
    expect(arbitrer).toHaveTextContent('3');
    expect(arbitrer).toHaveAttribute('href', '/administration/arbitrages');
  });

  test('voit les prochains rendez-vous avec leur motif, pas les factures', async () => {
    const appels = servir(role);
    afficher();

    const prochains = await screen.findByRole('list', {
      name: 'Prochains rendez-vous',
    });
    expect(within(prochains).getAllByRole('listitem')).toHaveLength(1);
    expect(prochains).toHaveTextContent(
      '23:59NDIAYE OmarChamp visuelEn attente',
    );
    expect(
      screen.getByRole('link', {
        name: 'Présents : 1 sur 1 rendez-vous passés',
      }),
    ).toHaveAttribute('href', '/gestion/rendez-vous');
    expect(screen.queryByText('À payer')).not.toBeInTheDocument();
    expect(appels.some((a) => a.includes('/billing/'))).toBe(false);
  });
});

test('écran d’arbitrage fermé par le serveur : pas de tuile, pas de panne', async () => {
  servir('DOCTEUR');
  server.use(
    http.get(`${env.API_URL}/analytics/arbitrages/`, () =>
      HttpResponse.json({}, { status: 403 }),
    ),
  );
  afficher();

  await lien(/À orienter/);
  await waitFor(() =>
    expect(
      screen.queryByLabelText('Chargement du chiffre'),
    ).not.toBeInTheDocument(),
  );
  expect(screen.queryByText('Valeurs à arbitrer')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('un échec est dit dans chaque case, jamais en zéro, et se réessaie', async () => {
  servir('DOCTEUR');
  server.use(
    http.get(
      `${env.API_URL}/analytics/a-orienter/`,
      () => HttpResponse.json({}, { status: 500 }),
      { once: true },
    ),
    http.get(
      `${env.API_URL}/dashboard/`,
      () => HttpResponse.json({}, { status: 500 }),
      { once: true },
    ),
  );
  const user = userEvent.setup();
  afficher();

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Les chiffres ne sont pas des zéros',
  );
  expect(await lien(/À orienter/)).toHaveTextContent(
    "Indisponible. Ce n'est pas un zéro.",
  );
  expect(await lien(/Examens aujourd'hui/)).toHaveTextContent(
    "Indisponible. Ce n'est pas un zéro.",
  );
  expect(screen.queryByText('0')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Réessayer' }));
  await waitFor(() =>
    expect(screen.getByRole('link', { name: /À orienter/ })).toHaveTextContent(
      'sans stade',
    ),
  );
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

describe('Accueil (STAFF)', () => {
  test('voit les arrivées à pointer : le total compte aussi les présents', async () => {
    servir('STAFF');
    afficher();

    const heros = await lien(/arrivées à pointer/);
    expect(heros).toHaveTextContent(
      '9 sur 20 inscrits arrivées à pointer · Campagne de dépistage A, Centre Médical Nord',
    );
    expect(heros).toHaveAttribute(
      'href',
      '/gestion/evenements/10/inscriptions',
    );
    expect(await lien(/présents$/)).toHaveTextContent('11 sur 20 présents');
    expect(
      await screen.findByText(/aujourd'hui, 08:00 – 17:00 · 60 places/),
    ).toBeVisible();
  });

  test('voit tous les rendez-vous du jour, passés compris', async () => {
    servir('STAFF');
    afficher();

    const liste = await screen.findByRole('list', {
      name: 'Rendez-vous du jour',
    });
    const lignes = within(liste).getAllByRole('listitem');
    expect(lignes[0]).toHaveTextContent('Présent');
    expect(lignes[1]).toHaveTextContent('En attente');
    expect(
      screen.getByRole('heading', { name: /Rendez-vous du jour/ }),
    ).toHaveTextContent('· 2 · 1 présent sur 1 passé');
  });

  test('voit ses quatre chiffres, et aucune liste clinique', async () => {
    const appels = servir('STAFF');
    afficher();

    expect(await lien(/À payer/)).toHaveTextContent(
      /3 factures À payer 45.000 F CFA · dont 3 créées aujourd'hui/,
    );
    expect(await lien(/Nouveaux patients/)).toHaveTextContent('38');
    expect(await lien(/Examens aujourd'hui/)).toHaveTextContent(
      '12 adultes · 5 enfants',
    );
    expect(await lien(/Rendez-vous aujourd'hui/)).toHaveTextContent(
      '1 en attente',
    );
    expect(appels).toContainEqual(
      `/depistage/patients/?created_after=${plusJours(aujourdhui(), -6)}&limit=1`,
    );
    expect(appels.some((a) => a.includes('/analytics/'))).toBe(false);
    expect(screen.queryByText('À orienter')).not.toBeInTheDocument();
  });

  test('sans événement ni rendez-vous, le dit au lieu d’une place vide', async () => {
    servir('STAFF');
    server.use(
      http.get(`${env.API_URL}/dashboard/`, () =>
        HttpResponse.json({
          ...mockDashboard,
          evenements: { ...mockDashboard.evenements, en_cours: [] },
        }),
      ),
      http.get(`${env.API_URL}/rendez-vous/`, () =>
        HttpResponse.json(page([])),
      ),
    );
    afficher();

    expect(
      await screen.findByText("Aucun rendez-vous aujourd'hui."),
    ).toBeVisible();
    expect(screen.queryByText(/arrivées à pointer/)).not.toBeInTheDocument();
  });
});
