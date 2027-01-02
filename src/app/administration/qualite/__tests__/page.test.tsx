import { http, HttpResponse, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, userEvent, waitFor, within } from '@/testing/test-utils';

import QualiteDonneesPage from '../page';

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
const rendre = (chemin: string, corps: JsonBodyType, status = 200) =>
  server.use(http.get(api(chemin), () => HttpResponse.json(corps, { status })));

const regle = (partiel: Record<string, unknown>) => ({
  famille: 'examens',
  gravite: 'majeure',
  explication: 'Explication de la règle.',
  nombre: 0,
  ...partiel,
});
const REGLES = [
  regle({
    code: 'doublons',
    libelle: 'Plusieurs examens pour un patient le même jour',
    gravite: 'critique',
    explication: 'Les mesures se dispersent entre les examens.',
    nombre: 3,
  }),
  regle({ code: 'sans_site', libelle: 'Examen sans site', nombre: 12 }),
  regle({ code: 'rafales', libelle: "Rafale d'examens" }),
  regle({
    code: 'conducteur_trop_jeune',
    famille: 'dossiers',
    libelle: 'Conducteur de moins de 16 ans',
    nombre: 6,
  }),
];

/** Capacités que le serveur donne à chaque rôle sur la qualité. */
const QUALITE: Partial<Record<Role, string[]>> = {
  DOCTEUR: ['quality.arbitrate', 'quality.clean', 'quality.signal'],
  ADMIN: ['quality.clean', 'quality.signal', 'config.view', 'config.manage'],
  DATA_ENTRY: ['quality.signal', 'config.view'],
};

const REGLAGES = {
  metier: [
    { cle: 'alerte_dossiers_mode', valeur: 'observation' },
    { cle: 'detecteurs_nuit_mode', valeur: 'observation' },
    { cle: 'nettoyage_automatique_mode', valeur: 'simulation' },
    { cle: 'rapport_qualite_mode', valeur: 'actif' },
    { cle: 'rapport_qualite_periodicite_jours', valeur: 7 },
  ],
  secrets: [],
};

function ouvrir(role: Role, onglet?: string) {
  seConnecter(role);
  server.use(
    http.get(api('/users/me/capabilities/'), () =>
      HttpResponse.json({
        capabilities: QUALITE[role] ?? [],
        is_superuser: role === 'SUPERUSER',
      }),
    ),
  );
  allerVers(`/administration/qualite${onglet ? `?onglet=${onglet}` : ''}`);
  return rendrePage(<QualiteDonneesPage />);
}
const onglets = async () =>
  (await screen.findAllByRole('tab')).map(({ textContent }) => textContent);

beforeEach(() => {
  rendre('/analytics/qualite/', REGLES);
  rendre('/analytics/qualite/nettoyage/historique/', []);
  rendre('/analytics/qualite/doublons/', []);
  rendre('/analytics/qualite/sites/doublons/', []);
  rendre('/clinic/settings/', { min_display_n: 10, rupture_window_exams: 30 });
  rendre('/depistage/sites/active/', {
    count: 1,
    next: null,
    previous: null,
    results: [{ id: 7, libelle: 'Site Alpha', code: 'A', is_active: true }],
  });
});

describe('Accès', () => {
  const TOUS = [
    'À corriger15',
    'En direct',
    'Signaux de la nuit',
    'Rapport qualité',
    'Nettoyage',
    'Automatisations',
  ];

  test.each(['DOCTEUR', 'ADMIN', 'SUPERUSER'] as const)(
    '%s : six onglets',
    async (role) => {
      ouvrir(role);
      expect(await onglets()).toEqual(TOUS);
    },
  );

  test('la saisie ne voit ni les signaux ni les automatisations', async () => {
    ouvrir('DATA_ENTRY');

    expect(await onglets()).toEqual([
      'À corriger15',
      'En direct',
      'Rapport qualité',
      'Nettoyage',
    ]);
    expect(screen.getByText('Vos saisies seulement.')).toBeVisible();
  });

  test('un onglet refusé au rôle ramène au premier', async () => {
    ouvrir('DATA_ENTRY', 'signaux');

    expect(
      await screen.findByRole('tab', { name: /À corriger/ }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test.each(['STAFF', 'TECHNICIEN'] as const)('%s : refusé', async (role) => {
    ouvrir(role);

    expect(
      await screen.findByText(/« Voir la qualité des données »/),
    ).toBeVisible();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  test('fermé par le serveur : un état clair, pas une erreur', async () => {
    rendre('/analytics/qualite/', { detail: 'Interdit.' }, 403);
    ouvrir('DOCTEUR');

    expect(
      await screen.findByText("Cet écran n'est pas ouvert ici"),
    ).toBeVisible();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText('Interdit.')).not.toBeInTheDocument();
  });
});

describe('À corriger', () => {
  test('une tuile par règle de saisie, les 30 derniers jours', async () => {
    let demande: URL | undefined;
    server.use(
      http.get(api('/analytics/qualite/'), ({ request }) => {
        demande = new URL(request.url);
        return HttpResponse.json(REGLES);
      }),
    );
    ouvrir('DOCTEUR');

    const tuile = (
      await screen.findByRole('heading', {
        name: 'Plusieurs examens pour un patient le même jour',
      })
    ).closest('li') as HTMLElement;
    expect(within(tuile).getByText('3')).toBeVisible();
    expect(within(tuile).getByText('Critique')).toBeVisible();
    expect(
      screen.getByText(/15 signalements · 30 derniers jours/),
    ).toBeVisible();

    const debut = new Date(demande?.searchParams.get('date_debut') ?? '');
    const fin = new Date(demande?.searchParams.get('date_fin') ?? '');
    expect((fin.getTime() - debut.getTime()) / 86_400_000).toBe(29);
  });

  test('les règles de dossier restent dans « Toutes les règles »', async () => {
    const user = userEvent.setup();
    ouvrir('DOCTEUR');

    await user.click(await screen.findByText('Toutes les règles (4)'));
    expect(
      screen.getByText('Conducteur de moins de 16 ans').closest('li'),
    ).toHaveTextContent('toute la base6');
    expect(
      screen.queryByRole('heading', { name: /Conducteur de moins/ }),
    ).not.toBeInTheDocument();
  });

  test('une panne ne se lit pas « aucune anomalie » et se réessaie', async () => {
    rendre('/analytics/qualite/', {}, 500);
    const user = userEvent.setup();
    ouvrir('DOCTEUR');

    await screen.findByText(/Les anomalies n'ont pas pu être chargées/);
    rendre('/analytics/qualite/', REGLES);
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('heading', { name: 'Examen sans site' }),
    ).toBeVisible();
  });

  test('médecin et super-utilisateur arbitrent, sans « Signaler à… »', async () => {
    ouvrir('DOCTEUR');

    expect(
      await screen.findByRole('link', { name: 'Valeurs à arbitrer' }),
    ).toHaveAttribute('href', '/administration/arbitrages');
    expect(
      screen.queryByRole('button', { name: /Signaler à…/ }),
    ).not.toBeInTheDocument();
  });

  test.each(['ADMIN', 'DATA_ENTRY'] as const)(
    '%s signale depuis l’anomalie',
    async (role) => {
      let corps: unknown;
      server.use(
        http.post(api('/signalements/create/'), async ({ request }) => {
          corps = await request.json();
          return HttpResponse.json({}, { status: 500 });
        }),
      );
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      ouvrir(role);

      // Rien à signaler sur une règle sans anomalie.
      await screen.findAllByText("Rafale d'examens");
      expect(
        screen.queryByRole('button', { name: /Signaler à… : Rafale/ }),
      ).not.toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: 'Signaler à… : Examen sans site' }),
      );
      const dialogue = within(await screen.findByRole('dialog'));
      expect(dialogue.getByLabelText(/Anomalie constatée/)).toHaveValue(
        'sans_site',
      );
      await user.type(dialogue.getByLabelText("Numéro de l'examen"), '42');
      await user.selectOptions(
        dialogue.getByLabelText('Profil prévenu'),
        'medecin',
      );
      await user.type(dialogue.getByLabelText('Message'), 'À rattacher');
      await user.click(
        dialogue.getByRole('button', { name: 'Envoyer le signalement' }),
      );

      await waitFor(() =>
        expect(corps).toEqual({
          type_examen: 'adulte',
          examen_id: 42,
          profil_destinataire: 'medecin',
          message: 'À rattacher',
          constat: 'sans_site',
        }),
      );
      expect(
        screen.queryByRole('link', { name: 'Valeurs à arbitrer' }),
      ).not.toBeInTheDocument();
    },
  );
});

describe('En direct', () => {
  test('examens du jour par site, total et alertes', async () => {
    rendre('/analytics/qualite/jour/', {
      sites: [
        {
          site_id: 7,
          examens: 12,
          finalises: 3,
          constats: { doublon_du_jour: 1 },
        },
        { site_id: null, examens: 2, finalises: 0, constats: {} },
      ],
    });
    ouvrir('DOCTEUR', 'direct');

    expect(
      await screen.findByRole('row', { name: 'Site Alpha 12 3' }),
    ).toBeVisible();
    expect(screen.getByRole('row', { name: 'Sans site 2 0' })).toBeVisible();
    expect(screen.getByRole('row', { name: 'Tous sites 14 3' })).toBeVisible();
    const alertes = within(
      screen.getByRole('region', { name: 'Alertes du jour' }),
    );
    expect(alertes.getByText(/Un autre examen existe déjà/)).toBeVisible();
    expect(alertes.getByText('Critique')).toBeVisible();
  });

  test('journée vide', async () => {
    rendre('/analytics/qualite/jour/', { sites: [] });
    ouvrir('DATA_ENTRY', 'direct');
    expect(await screen.findByText("Aucun examen aujourd'hui.")).toBeVisible();
  });

  test('panne', async () => {
    rendre('/analytics/qualite/jour/', {}, 500);
    ouvrir('DATA_ENTRY', 'direct');
    expect(
      await screen.findByText(/examens du jour n'ont pas pu être chargés/),
    ).toBeVisible();
  });
});

describe('Signaux de la nuit', () => {
  const DETECTEURS = {
    detecteurs: [
      {
        code: 'nuit_rupture_collecte',
        gravite: 'majeure',
        constats: [
          {
            site_id: 7,
            mesure: 'pachymetrie',
            indicateur: 'renseignee',
            date: '2026-10-12',
            avant: 0.92,
            apres: 0,
          },
        ],
      },
      {
        code: 'nuit_codes_sentinelles',
        gravite: 'majeure',
        constats: [
          { site_id: 7, mesure: 'tension', valeurs: 4, renseignees: 292 },
        ],
      },
      { code: 'nuit_recopie_od_og', gravite: 'mineure', constats: [] },
    ],
  };

  test('une ligne par constat, petits nombres masqués', async () => {
    rendre('/analytics/qualite/detecteurs/', DETECTEURS);
    ouvrir('ADMIN', 'signaux');

    expect(
      await screen.findByText(
        'Site Alpha — pachymétrie (mesure renseignée) : de 92 % à 0 % depuis le 12/10/2026 (fenêtre de 30 examens)',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Site Alpha — tension oculaire : moins de 10 codes « non mesuré » sur 292 valeurs',
      ),
    ).toBeVisible();
    expect(screen.getByText('Aucun constat.')).toBeVisible();
  });

  test('sans effectif connu, pas de pourcentage', async () => {
    rendre('/analytics/qualite/detecteurs/', DETECTEURS);
    rendre('/clinic/settings/', {}, 500);
    ouvrir('DOCTEUR', 'signaux');

    expect(
      await screen.findByText(
        'Site Alpha — pachymétrie (mesure renseignée) : rupture depuis le 12/10/2026',
      ),
    ).toBeVisible();
  });
});

describe('Rapport qualité', () => {
  test('30 jours contre les 30 précédents, par famille', async () => {
    const debuts = new Set<string>();
    server.use(
      http.get(api('/analytics/qualite/'), ({ request }) => {
        const debut = new URL(request.url).searchParams.get('date_debut') ?? '';
        debuts.add(debut);
        const avant = debut === [...debuts].sort()[0] && debuts.size === 2;
        return HttpResponse.json([
          regle({ code: 'doublons', libelle: 'D', nombre: avant ? 24 : 11 }),
          regle({
            code: 'sans_site_enfant',
            libelle: 'S',
            nombre: avant ? 2 : 4,
          }),
        ]);
      }),
    );
    ouvrir('DATA_ENTRY', 'rapport');

    expect(
      await screen.findByRole('row', { name: 'Doublons 11 24 En baisse' }),
    ).toBeVisible();
    expect(
      screen.getByRole('row', { name: 'Sites manquants < 10 < 10 En hausse' }),
    ).toBeVisible();
  });
});

describe('Nettoyage', () => {
  const PLAN = {
    jour: '2026-10-23',
    examens_concernes: 20,
    patients: 18,
    fusions: 2,
    supprimes: 1,
    conflits: 1,
    simulation: true,
    rapport: '',
  };

  test('simuler, puis confirmer, puis seulement appliquer', async () => {
    const envois: [string, unknown][] = [];
    rendre('/analytics/qualite/doublons/', [
      { jour: '2026-10-20', patient_id: 1, examens: 2 },
      { jour: '2026-10-23', patient_id: 2, examens: 2 },
      { jour: '2026-10-23', patient_id: 3, examens: 2 },
    ]);
    server.use(
      http.post(
        api('/analytics/qualite/nettoyage/simulation/'),
        async ({ request }) => {
          envois.push(['simulation', await request.json()]);
          return HttpResponse.json(PLAN);
        },
      ),
      http.post(api('/analytics/qualite/nettoyage/'), async ({ request }) => {
        envois.push(['application', await request.json()]);
        return HttpResponse.json({ ...PLAN, arbitrages_crees: 1 });
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    ouvrir('DOCTEUR', 'nettoyage');

    const jour = await screen.findByLabelText('Journée');
    expect(
      within(jour)
        .getAllByRole('option')
        .map(({ textContent }) => textContent),
    ).toEqual(['23/10/2026', '20/10/2026']);
    // Aucun patient n'est nommé ni relié.
    expect(screen.queryByText(/Patient/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simuler' }));
    await user.click(await screen.findByRole('button', { name: 'Appliquer' }));
    expect(
      await screen.findByText(/Le passage restera restaurable/),
    ).toBeVisible();
    expect(envois).toHaveLength(1);

    await user.click(
      screen.getByRole('button', { name: "Confirmer l'application" }),
    );
    const demande = { jour: '2026-10-23', operation: 'doublons' };
    await waitFor(() =>
      expect(envois).toEqual([
        ['simulation', demande],
        ['application', demande],
      ]),
    );
  });

  test('réunir deux écritures d’un site demande confirmation', async () => {
    let corps: unknown;
    rendre('/analytics/qualite/sites/doublons/', [
      {
        cle: 'alpha',
        sites: [
          { id: 7, libelle: 'Site Alpha', code: 'A', is_active: true },
          { id: 8, libelle: 'SITE ALPHA', code: 'B', is_active: true },
        ],
      },
    ]);
    server.use(
      http.post(
        api('/analytics/qualite/sites/fusion/'),
        async ({ request }) => {
          corps = await request.json();
          return HttpResponse.json({});
        },
      ),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    ouvrir('ADMIN', 'nettoyage');

    await user.click(
      await screen.findByRole('button', {
        name: 'Réunir sous « Site Alpha »',
      }),
    );
    expect(corps).toBeUndefined();
    await user.click(await screen.findByRole('button', { name: 'Réunir' }));
    await waitFor(() => expect(corps).toEqual({ garde: 7, doublons: [8] }));
  });

  test('la saisie lit l’historique sans rien nettoyer', async () => {
    ouvrir('DATA_ENTRY', 'nettoyage');

    expect(
      await screen.findByText('Aucun nettoyage exécuté à ce jour.'),
    ).toBeVisible();
    expect(screen.queryByText("Doublons d'examens")).not.toBeInTheDocument();
    expect(
      screen.queryByText('Sites écrits deux fois'),
    ).not.toBeInTheDocument();
  });

  test('rien à nettoyer : deux phrases, aucun bouton', async () => {
    ouvrir('DOCTEUR', 'nettoyage');

    expect(await screen.findByText('Aucun doublon à nettoyer.')).toBeVisible();
    expect(
      await screen.findByText('Aucun site écrit deux fois.'),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Simuler' }),
    ).not.toBeInTheDocument();
  });
});

describe('Automatisations', () => {
  beforeEach(() => {
    rendre('/reglages/', REGLAGES);
    rendre('/analytics/rappels/statistiques/', {
      rappels: [
        {
          code: 'ametropie',
          libelle: 'Amétropie sans diagnostic',
          emis: 38,
          confirmes: 20,
          ecartes: 4,
        },
      ],
    });
  });

  test('le médecin voit les rappels, pas les modes', async () => {
    ouvrir('DOCTEUR', 'automatisations');

    expect(await screen.findByText('écartés < 10 sur 38')).toBeVisible();
    expect(
      screen.queryByRole('region', { name: 'Automatisations' }),
    ).not.toBeInTheDocument();
  });

  test('l’administrateur change un mode avec un motif, pas les cliniques', async () => {
    const envois: [string, unknown][] = [];
    server.use(
      http.patch(api('/reglages/:cle/'), async ({ request, params }) => {
        envois.push([String(params.cle), await request.json()]);
        return HttpResponse.json({});
      }),
    );
    const user = userEvent.setup();
    ouvrir('ADMIN', 'automatisations');

    const modes = within(
      await screen.findByRole('radiogroup', {
        name: 'Mode : Alerte du soir sur les règles de dossier',
      }),
    );
    expect(screen.getByText('1 sur 4')).toBeVisible();
    expect(screen.getByText('Tous les 7 jours')).toBeVisible();
    expect(screen.getByText('Mode : simulation')).toBeVisible();
    expect(
      screen.queryByRole('radiogroup', { name: 'Mode : Détecteurs de nuit' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Rappels à la conclusion'),
    ).not.toBeInTheDocument();

    await user.click(modes.getByRole('radio', { name: 'Active' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText(/Écrivez le motif/)).toBeVisible();
    expect(envois).toEqual([]);

    await user.type(
      screen.getByLabelText('Pourquoi ce changement ?'),
      'Deux semaines sans fausse alerte',
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() =>
      expect(envois).toEqual([
        [
          'alerte_dossiers_mode',
          { valeur: 'active', motif: 'Deux semaines sans fausse alerte' },
        ],
      ]),
    );
  });

  test('le super-utilisateur change aussi les modes cliniques', async () => {
    ouvrir('SUPERUSER', 'automatisations');

    expect(
      await screen.findByRole('radiogroup', {
        name: 'Mode : Nettoyage automatique des doublons',
      }),
    ).toBeVisible();
    expect(await screen.findByText('Rappels à la conclusion')).toBeVisible();
  });
});

test('l’onglet ouvert vit dans l’adresse', async () => {
  rendre('/analytics/qualite/jour/', { sites: [] });
  const user = userEvent.setup();
  ouvrir('DOCTEUR');

  await user.click(await screen.findByRole('tab', { name: 'En direct' }));
  expect(routeur.replace).toHaveBeenLastCalledWith(
    '/administration/qualite?onglet=direct',
    { scroll: false },
  );
});
