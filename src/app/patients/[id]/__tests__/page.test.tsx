import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { mockDriver1 } from '@/testing/mocks/handlers/drivers';
import {
  mockPatientFull,
  patientsHandlers,
} from '@/testing/mocks/handlers/patients';
import { sitesHandlers } from '@/testing/mocks/handlers/sites';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { fireEvent, screen, waitFor, within } from '@/testing/test-utils';

import PatientDetailPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const url = (chemin: string) => `${env.API_URL}${chemin}`;
const annonces = vi.fn();

/** L'API de la fiche, modifiable par chaque test. */
let patient: Record<string, unknown>;
let examens: { adult: unknown[]; child: unknown[] };
let antecedent: unknown;
let driver: Record<string, unknown> | null;
/** `null` : pas de dossier ; un nombre sans `driver` : dossier archivé. */
let driverId: number | null;
let envois: [string, unknown][];

const examen = (id: number, created: string, reste = {}) => ({
  id,
  numero_examen: `EX-${id}`,
  patient: 1,
  patient_name: 'Aminata Diallo',
  site: 1,
  site_libelle: 'Thiès',
  is_completed: false,
  created,
  modified: created,
  ...reste,
});

const recevoir = (
  methode: 'post' | 'patch' | 'put',
  chemin: string,
  reponse: (corps: any) => object | Response = () => ({ id: 1 }),
) =>
  http[methode](url(chemin), async ({ request }) => {
    const texte = await request.text();
    const corps = texte ? JSON.parse(texte) : null;
    envois.push([`${methode} ${new URL(request.url).pathname}`, corps]);
    const rendu = reponse(corps);
    return rendu instanceof Response ? rendu : HttpResponse.json(rendu);
  });

beforeEach(() => {
  patient = { ...mockPatientFull, phone_number: '+221771234567' };
  examens = { adult: [], child: [] };
  antecedent = null;
  driver = null;
  driverId = null;
  envois = [];
  annonces.mockClear();
  routeur.push.mockClear();
  useNotifications.setState({ notifications: [], addNotification: annonces });
  server.use(
    http.get(url('/depistage/patients/1/'), () => HttpResponse.json(patient)),
    http.get(url('/depistage/patients/1/examens/'), () =>
      HttpResponse.json(examens),
    ),
    http.get(url('/depistage/patients/1/antecedent/'), () =>
      antecedent
        ? HttpResponse.json(antecedent as object)
        : new HttpResponse(null, { status: 404 }),
    ),
    // La liste sert à trouver le numéro du dossier conducteur.
    http.get(url('/depistage/patients/'), () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [{ id: 1, driver_id: driverId }],
      }),
    ),
    http.get(url('/conducteurs/:id/'), () =>
      driver
        ? HttpResponse.json(driver)
        : new HttpResponse(null, { status: 404 }),
    ),
    http.get(url('/conducteurs/'), () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] }),
    ),
    recevoir('post', '/depistage/patients/1/corriger-naissance/', (corps) => {
      patient = { ...patient, date_de_naissance: corps.date_de_naissance };
      return { id: 1, is_adult: true, ...corps };
    }),
    recevoir('patch', '/depistage/patients/1/edit/', (corps) => {
      patient = { ...patient, ...corps };
      return patient;
    }),
    recevoir('put', '/conducteurs/5/edit/', (corps) => {
      driver = { ...driver, ...corps };
      return driver!;
    }),
    recevoir('patch', '/conducteurs/5/accidents/'),
    ...patientsHandlers,
    ...sitesHandlers,
  );
});

const enConducteur = () => {
  driverId = 5;
  driver = { ...mockDriver1, id: 5 };
  patient = { ...patient, has_driver: true };
};
const enStatutRetire = () => {
  driverId = 5;
  driver = null;
  patient = { ...patient, has_driver: true };
};

async function afficher(role: Role = 'DOCTEUR', adresse = '/patients/1') {
  seConnecter(role);
  allerVers(adresse, { id: '1' });
  const user = rendrePage(<PatientDetailPage />);
  await screen.findByRole('heading', { name: 'Aminata Diallo' });
  return user;
}
const bouton = (name: string | RegExp) => screen.getByRole('button', { name });
const region = (name: string) => screen.findByRole('region', { name });

const AUJOURDHUI = () => new Date(Date.now() - 10 * 60_000).toISOString();

// =============================================================================
// EN-TÊTE
// =============================================================================

describe('Fiche — en-tête', () => {
  test('dit qui est la personne : type, âge, sexe, téléphone', async () => {
    await afficher();
    const tete = await region('Aminata Diallo');
    expect(within(tete).getByText('Adulte')).toBeVisible();
    expect(within(tete).getByText('36 ans')).toBeVisible();
    expect(within(tete).getByText('Femme')).toBeVisible();
    expect(within(tete).getByText('77 123 45 67')).toBeVisible();
    expect(within(tete).getByText(/^Examen adulte \(36 ans le/)).toBeVisible();
    expect(tete).not.toHaveTextContent('PAT-2026-001');
  });

  test('un enfant sans téléphone montre celui de son parent, et sa date estimée', async () => {
    patient = {
      ...patient,
      is_adult: false,
      age: 8,
      phone_number: null,
      guardian_phone_number: '+221775550000',
      date_naissance_approximative: true,
      date_de_naissance: '2018-01-01',
    };
    await afficher();
    const tete = await region('Aminata Diallo');
    expect(within(tete).getByText('Enfant')).toBeVisible();
    expect(
      within(tete).getByText('Environ 8 ans (née vers 2018)'),
    ).toBeVisible();
    expect(within(tete).getByText('77 555 00 00 (parent)')).toBeVisible();
    expect(within(tete).getByText(/^Examen enfant/)).toBeVisible();
  });

  test('conducteur actif : « Conducteur » ; statut retiré : « Adulte »', async () => {
    enStatutRetire();
    await afficher();
    const tete = await region('Aminata Diallo');
    expect(await within(tete).findByText('Adulte')).toBeVisible();
    expect(within(tete).queryByText('Conducteur')).not.toBeInTheDocument();
  });

  test('une fiche absente et une panne ne se disent pas pareil', async () => {
    seConnecter('DOCTEUR');
    allerVers('/patients/1', { id: '1' });
    server.use(
      http.get(
        url('/depistage/patients/1/'),
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    rendrePage(<PatientDetailPage />);
    expect(
      await screen.findByText("La fiche n'a pas pu être chargée."),
    ).toBeVisible();
    expect(screen.queryByText(/n'existe pas/)).not.toBeInTheDocument();
  });
});

// =============================================================================
// NOUVEL EXAMEN
// =============================================================================

describe('Fiche — nouvel examen', () => {
  async function choisirSite(user: Awaited<ReturnType<typeof afficher>>) {
    const groupe = screen.getByRole('group', { name: /^Site de l'examen/ });
    await user.click(within(groupe).getByRole('combobox'));
    await user.click(await screen.findByText('Thiès Centre'));
  }

  test("demande le site, sans valeur d'avance, puis ouvre l'examen", async () => {
    server.use(
      recevoir('post', '/depistage/examens/adultes/create/', () => ({
        id: 70,
      })),
    );
    const user = await afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Nouvel examen' }),
    );
    await user.click(bouton("Créer l'examen"));
    expect(screen.getByText('Choisissez le site.')).toBeVisible();
    expect(envois).toEqual([]);

    await choisirSite(user);
    await user.click(bouton("Créer l'examen"));
    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/exams/adult/70'),
    );
    expect(envois[0][1]).toEqual({ patient_id: 1, site_id: 2 });
  });

  test.each<[Role, string]>([
    ['DOCTEUR', "Reprendre l'examen du jour"],
    ['TECHNICIEN', "Reprendre l'examen du jour"],
    ['STAFF', "Ouvrir l'examen du jour"],
  ])(
    "examen du jour : la fiche le dit d'emblée, %s lit « %s »",
    async (role, libelle) => {
      examens.adult = [examen(31, AUJOURDHUI())];
      const user = await afficher(role);
      expect(
        await screen.findByText(
          /Un examen a été créé pour ce patient il y a 1\d min \(Thiès\)/,
        ),
      ).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Nouvel examen' }),
      ).not.toBeInTheDocument();
      await user.click(await screen.findByRole('button', { name: libelle }));
      expect(routeur.push).toHaveBeenCalledWith('/exams/adult/31');
    },
  );

  /** Examens adulte et enfant passent par la même garde. */
  test.each([
    ['adulte', true, 'adultes', 'adult'],
    ['enfant', false, 'enfants', 'child'],
  ])(
    'second examen %s : motif obligatoire quand la garde bloque',
    async (_nom, is_adult, route, page) => {
      patient = { ...patient, is_adult };
      server.use(
        recevoir(
          'post',
          `/depistage/examens/${route}/create/`,
          ({ motif_reprise }) =>
            motif_reprise
              ? { id: 71 }
              : HttpResponse.json(
                  {
                    detail: 'Déjà ouvert',
                    examen_existant_id: 31,
                    il_y_a_minutes: 130,
                    site_libelle: 'Mbour',
                    action: 'bloquer',
                  },
                  { status: 409 },
                ),
        ),
      );
      const user = await afficher();
      await user.click(
        await screen.findByRole('button', { name: 'Nouvel examen' }),
      );
      await choisirSite(user);
      await user.click(bouton("Créer l'examen"));

      expect(
        await screen.findByText(
          'Un examen a été créé pour ce patient il y a 2 h (Mbour).',
        ),
      ).toBeVisible();
      await user.click(bouton('Créer le second examen'));
      expect(
        screen.getByText('Donnez le motif du second examen.'),
      ).toBeVisible();
      expect(envois).toHaveLength(1);

      await user.type(
        screen.getByRole('textbox', { name: /Motif du second examen/ }),
        'reprise',
      );
      expect(screen.getByText('7 / 200')).toBeVisible();
      await user.click(bouton('Créer le second examen'));
      await waitFor(() =>
        expect(routeur.push).toHaveBeenCalledWith(`/exams/${page}/71`),
      );
      expect(envois[1][1]).toEqual({
        patient_id: 1,
        site_id: 2,
        motif_reprise: 'reprise',
      });
      // Un 409 est un choix à faire, pas une panne.
      expect(annonces).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' }),
      );
    },
  );

  test('garde réglée sur « confirmer » : une question, sans motif', async () => {
    server.use(
      recevoir('post', '/depistage/examens/adultes/create/', ({ confirmer }) =>
        confirmer
          ? { id: 72 }
          : HttpResponse.json(
              { examen_existant_id: 31, action: 'confirmer' },
              { status: 409 },
            ),
      ),
    );
    const user = await afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Nouvel examen' }),
    );
    await choisirSite(user);
    await user.click(bouton("Créer l'examen"));
    await screen.findByRole('alertdialog', {
      name: 'Créer un second examen pour Aminata Diallo ?',
    });
    await user.click(bouton('Confirmer'));
    await waitFor(() =>
      expect(envois[1]?.[1]).toEqual({
        patient_id: 1,
        site_id: 2,
        confirmer: true,
      }),
    );
  });

  test('garde réglée sur « avertir » : créé, et l’avis est montré', async () => {
    server.use(
      recevoir('post', '/depistage/examens/adultes/create/', () => ({
        id: 73,
        avertissement: { message: 'Un autre examen date de ce matin.' },
      })),
    );
    const user = await afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Nouvel examen' }),
    );
    await choisirSite(user);
    await user.click(bouton("Créer l'examen"));
    await waitFor(() =>
      expect(annonces).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'warning',
          message: 'Un autre examen date de ce matin.',
        }),
      ),
    );
    expect(routeur.push).toHaveBeenCalledWith('/exams/adult/73');
  });
});

// =============================================================================
// ONGLET EXAMENS
// =============================================================================

describe('Fiche — onglet Examens', () => {
  const lignes = async () => {
    const liste = await region('Examens de Aminata Diallo');
    return within(await within(liste).findByRole('list')).getAllByRole(
      'listitem',
    );
  };

  test('une seule liste, du plus récent au plus ancien', async () => {
    examens = {
      adult: [
        examen(10, '2026-03-01T10:00:00Z', { is_completed: true }),
        examen(11, '2026-05-01T10:00:00Z', { site_libelle: null }),
      ],
      child: [examen(20, '2026-04-01T10:00:00Z')],
    };
    server.use(
      http.get(url('/depistage/examens/enfants/'), ({ request }) => {
        const params = new URL(request.url).searchParams;
        expect(params.get('patient')).toBe('1');
        expect(params.get('is_completed')).toBe('true');
        return HttpResponse.json({ count: 1, results: [{ id: 20 }] });
      }),
    );
    await afficher();
    const [recent, enfant, ancien] = await lignes();

    expect(recent).toHaveTextContent('01/05/2026');
    expect(recent).toHaveTextContent('Site non renseigné');
    expect(recent).toHaveTextContent('En cours');
    expect(
      await within(recent).findByRole('link', { name: /^Reprendre/ }),
    ).toHaveAttribute('href', '/exams/adult/11');

    // Un examen d'enfant terminé se lit « Terminé ».
    expect(enfant).toHaveTextContent('Terminé');
    expect(
      within(enfant).getByRole('link', { name: /^Ouvrir/ }),
    ).toHaveAttribute('href', '/exams/child/20?section=conclusion');
    expect(ancien).toHaveTextContent('01/03/2026');
    expect(
      screen.queryByRole('button', { name: /supprimer|modifier le site/i }),
    ).not.toBeInTheDocument();
  });

  test.each<[Role, string, string]>([
    ['TECHNICIEN', 'Reprendre', '/exams/adult/10'],
    ['STAFF', 'Ouvrir', '/exams/adult/10'],
  ])(
    "%s : « %s » en cours, et jamais d'arrivée sur la conclusion",
    async (role, libelle, terminee) => {
      examens.adult = [
        examen(11, '2026-05-01T10:00:00Z'),
        examen(10, '2026-03-01T10:00:00Z', { is_completed: true }),
      ];
      await afficher(role);
      const [enCours, fini] = await lignes();
      expect(
        await within(enCours).findByRole('link', {
          name: new RegExp(`^${libelle}`),
        }),
      ).toBeVisible();
      expect(
        within(fini).getByRole('link', { name: /^Ouvrir/ }),
      ).toHaveAttribute('href', terminee);
    },
  );

  test("état d'un examen d'enfant illisible : on n'écrit pas « En cours »", async () => {
    examens.child = [examen(20, '2026-04-01T10:00:00Z')];
    server.use(
      http.get(
        url('/depistage/examens/enfants/'),
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await afficher();
    const [ligne] = await lignes();
    expect(ligne).not.toHaveTextContent('En cours');
    expect(within(ligne).getByRole('link', { name: /^Ouvrir/ })).toBeVisible();
  });

  test.each([
    [
      'adulte',
      'adult',
      { adult: [examen(10, '2026-03-01T10:00:00Z')], child: [] },
    ],
    [
      'enfant',
      'child',
      { adult: [], child: [examen(10, '2026-03-01T10:00:00Z')] },
    ],
  ])(
    "les commentaires s'ouvrent pour un examen %s",
    async (_n, genre, liste) => {
      examens = liste;
      const lus: string[] = [];
      server.use(
        http.get(url('/depistage/examens/enfants/'), () =>
          HttpResponse.json({ count: 0, results: [] }),
        ),
        http.get(
          url('/depistage/examens/:genre/:id/comments/'),
          ({ params }) => {
            lus.push(`${params.genre}/${params.id}`);
            return HttpResponse.json([]);
          },
        ),
      );
      const user = await afficher();
      await user.click(
        await screen.findByRole('button', {
          name: "Commentaires de l'examen du 01/03/2026",
        }),
      );
      await screen.findByRole('dialog', { name: 'Commentaires' });
      await waitFor(() => expect(lus).toEqual([`${genre}/10`]));
    },
  );

  test("sans examen ni antécédent, l'écran le dit", async () => {
    await afficher();
    expect(
      await screen.findByText("Aucun examen pour l'instant."),
    ).toBeVisible();
    expect(
      await screen.findByText('Notés à la première étape du premier examen.'),
    ).toBeVisible();
  });

  test("un échec de chargement n'est pas présenté comme « aucun examen », et se réessaie", async () => {
    let appels = 0;
    server.use(
      http.get(url('/depistage/patients/1/examens/'), () => {
        appels += 1;
        return appels === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json({ adult: [], child: [] });
      }),
    );
    const user = await afficher();
    expect(
      await screen.findByText(/Impossible de charger les examens/),
    ).toBeVisible();
    expect(screen.queryByText(/Aucun examen/)).not.toBeInTheDocument();
    await user.click(bouton('Réessayer'));
    expect(
      await screen.findByText("Aucun examen pour l'instant."),
    ).toBeVisible();
  });

  test('antécédents : quatre tuiles, et « Non » seulement si on l’a répondu', async () => {
    antecedent = {
      id: 1,
      patient: 1,
      has_antecedents: null,
      has_antecedents_medico_chirurgicaux: true,
      antecedents_medico_chirurgicaux: ['Diabète'],
      has_pathologie_ophtalmologique: false,
      pathologie_ophtalmologique: [],
      familial: [],
      uses_screen: null,
      addiction: false,
      created: '2026-01-01T00:00:00Z',
      modified: '2026-02-03T10:00:00Z',
    };
    await afficher();
    const carte = await region('Antécédents');
    expect(await within(carte).findByText('Notés le 03/02/2026')).toBeVisible();
    expect(within(carte).getByText('Diabète')).toBeVisible();
    // Le « non » des yeux n'a jamais été posé : aucune réponse générale.
    expect(within(carte).getByText('Non renseigné')).toBeVisible();
    expect(within(carte).getByText('Aucun noté')).toBeVisible();
    expect(within(carte).getByText('Écrans : non renseigné')).toBeVisible();
    expect(within(carte).queryByText(/^Non ·/)).not.toBeInTheDocument();
    // Ils se saisissent à la première étape d'un examen.
    expect(
      within(carte).queryByRole('button', { name: /Modifier/ }),
    ).not.toBeInTheDocument();
  });
});

// =============================================================================
// ONGLET IDENTITÉ
// =============================================================================

describe('Fiche — onglet Identité', () => {
  const IDENTITE = '/patients/1?tab=identite';

  test('deux onglets ; les anciens liens arrivent au bon endroit', async () => {
    const user = await afficher('DOCTEUR', '/patients/1?tab=information');
    expect(
      screen.getAllByRole('tab').map((onglet) => onglet.textContent),
    ).toEqual(['Examens', 'Identité']);
    expect(screen.getByRole('tab', { name: 'Identité' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(screen.getByRole('tab', { name: 'Examens' }));
    expect(await region('Examens de Aminata Diallo')).toBeVisible();
  });

  test("n'envoie que ce qui a changé", async () => {
    const user = await afficher('STAFF', IDENTITE);
    await user.click(await screen.findByRole('button', { name: 'Modifier' }));
    const nom = screen.getByRole('textbox', { name: /^Nom/ });
    await user.clear(nom);
    await user.type(nom, 'Essai');
    await user.click(screen.getByRole('checkbox', { name: /approximative/ }));
    await user.click(bouton('Enregistrer'));

    await waitFor(() =>
      expect(annonces).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Fiche enregistrée' }),
      ),
    );
    expect(envois).toEqual([
      [
        'patch /depistage/patients/1/edit/',
        { last_name: 'Essai', date_naissance_approximative: true },
      ],
    ]);
    expect(
      await screen.findByRole('button', { name: 'Modifier' }),
    ).toBeVisible();
  });

  test('« Annuler » rend la fiche telle quelle', async () => {
    const user = await afficher('DOCTEUR', IDENTITE);
    await user.click(await screen.findByRole('button', { name: 'Modifier' }));
    await user.type(screen.getByRole('textbox', { name: /^Nom/ }), 'X');
    await user.click(bouton('Annuler'));
    const carte = await region('État civil et contact');
    expect(within(carte).getByText('Diallo')).toBeVisible();
    await user.click(bouton('Modifier'));
    expect(screen.getByRole('textbox', { name: /^Nom/ })).toHaveValue('Diallo');
    expect(envois).toEqual([]);
  });

  test("changer d'onglet ne perd pas la saisie", async () => {
    const user = await afficher('DOCTEUR', IDENTITE);
    await user.click(await screen.findByRole('button', { name: 'Modifier' }));
    await user.type(screen.getByRole('textbox', { name: /^Nom/ }), 'X');
    await user.click(screen.getByRole('tab', { name: 'Examens' }));
    await user.click(screen.getByRole('tab', { name: 'Identité' }));
    expect(screen.getByRole('textbox', { name: /^Nom/ })).toHaveValue(
      'DialloX',
    );
  });

  describe('date de naissance', () => {
    const dater = (valeur: string) =>
      fireEvent.change(screen.getByLabelText(/^Date de naissance/), {
        target: { value: valeur },
      });

    test('avec des examens, un motif est demandé et part avec la date', async () => {
      const user = await afficher('DOCTEUR', IDENTITE);
      await user.click(await screen.findByRole('button', { name: 'Modifier' }));
      dater('1980-01-02');
      await user.click(bouton('Enregistrer'));
      expect(
        await screen.findByText('Choisissez le motif du changement de date.'),
      ).toBeVisible();
      expect(envois).toEqual([]);

      const motif = screen.getByRole('combobox', { name: /^Motif/ });
      await user.selectOptions(motif, 'Autre (préciser)');
      await user.click(bouton('Enregistrer'));
      expect(await screen.findByText('Précisez le motif.')).toBeVisible();
      await user.type(
        screen.getByRole('textbox', { name: /^Préciser/ }),
        'lue sur le permis',
      );
      await user.click(bouton('Enregistrer'));
      await waitFor(() =>
        expect(envois).toEqual([
          [
            'post /depistage/patients/1/corriger-naissance/',
            { date_de_naissance: '1980-01-02', motif: 'lue sur le permis' },
          ],
        ]),
      );
    });

    test('sans examen, aucun motif', async () => {
      patient = { ...patient, examens_count: { adult: 0, child: 0 } };
      const user = await afficher('DOCTEUR', IDENTITE);
      await user.click(await screen.findByRole('button', { name: 'Modifier' }));
      dater('1980-01-02');
      expect(
        screen.queryByRole('combobox', { name: /^Motif/ }),
      ).not.toBeInTheDocument();
      await user.click(bouton('Enregistrer'));
      await waitFor(() => expect(envois).toHaveLength(1));
    });

    test('le refus du serveur se lit sous le champ', async () => {
      patient = { ...patient, examens_count: { adult: 0, child: 0 } };
      server.use(
        recevoir('post', '/depistage/patients/1/corriger-naissance/', () =>
          HttpResponse.json(
            { detail: 'Cette date ferait de ce patient un mineur de 6 ans.' },
            { status: 409 },
          ),
        ),
      );
      const user = await afficher('DOCTEUR', IDENTITE);
      await user.click(await screen.findByRole('button', { name: 'Modifier' }));
      dater('2020-01-01');
      await user.click(bouton('Enregistrer'));
      expect(await screen.findByText(/un mineur de 6 ans/)).toBeVisible();
      expect(screen.getByLabelText(/^Date de naissance/)).toBeInvalid();
    });
  });

  test('un téléphone déjà pris se signale sous le champ, avec le nom', async () => {
    const user = await afficher('DOCTEUR', IDENTITE);
    await user.click(await screen.findByRole('button', { name: 'Modifier' }));
    const telephone = screen.getByRole('textbox', { name: 'Téléphone' });
    fireEvent.change(telephone, { target: { value: '+221770000004' } });
    expect(
      await screen.findByRole('link', {
        name: 'Ouvrir la fiche de Fatou Diop',
      }),
    ).toBeVisible();
  });
});

describe('Fiche — conduite', () => {
  const IDENTITE = '/patients/1?tab=identite';

  test('lecture : permis en clair, et permis expiré signalé', async () => {
    enConducteur();
    driver = { ...driver, date_peremption_permis: '2020-06-15' };
    await afficher('DOCTEUR', IDENTITE);
    expect(await screen.findByText('SN-00001')).toBeVisible();
    const carte = await region('Conduite');
    expect(
      within(carte).getByText('Permis expiré le 15/06/2020.'),
    ).toBeVisible();
    expect(within(carte).getByText('Privé')).toBeVisible();
    const accidents = await region('État et accidents');
    expect(within(accidents).getAllByText('Non renseigné')).toHaveLength(4);
  });

  test('un seul « Modifier » pour tout ; permis et accidents partent à part', async () => {
    enConducteur();
    driver = {
      ...driver,
      corporel_dommage: true,
      corporel_dommage_type: 'itt 1 semaine',
    };
    const user = await afficher('DATA_ENTRY', IDENTITE);
    await screen.findByText('SN-00001');
    expect(screen.getAllByRole('button', { name: 'Modifier' })).toHaveLength(1);
    await user.click(bouton('Modifier'));
    await user.selectOptions(
      screen.getByRole('combobox', { name: /^Zone de résidence/ }),
      'Thiès',
    );
    await user.type(
      screen.getByRole('spinbutton', { name: "Nombre d'accidents" }),
      '2',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Dommage corporel' }),
      'Non',
    );
    expect(
      screen.queryByRole('combobox', { name: "Durée de l'ITT" }),
    ).not.toBeInTheDocument();
    await user.click(bouton('Enregistrer'));

    await waitFor(() =>
      expect(envois).toEqual([
        ['put /conducteurs/5/edit/', { zone_de_residence: 'Thies' }],
        [
          'patch /conducteurs/5/accidents/',
          // La gravité d'un dommage devenu « non » ne reste pas derrière ; un
          // dommage laissé sans réponse ne part pas en « non ».
          {
            nombre_accidents: 2,
            corporel_dommage: false,
            corporel_dommage_type: null,
          },
        ],
      ]),
    );
  });

  test('zéro accident et une date ne vont pas ensemble', async () => {
    enConducteur();
    const user = await afficher('DOCTEUR', IDENTITE);
    await screen.findByText('SN-00001');
    await user.click(bouton('Modifier'));
    await user.type(
      screen.getByRole('spinbutton', { name: "Nombre d'accidents" }),
      '0',
    );
    fireEvent.change(screen.getByLabelText('Date du dernier accident'), {
      target: { value: '2024-01-01' },
    });
    await user.click(bouton('Enregistrer'));
    expect(
      await screen.findByText(/Zéro accident ne va pas avec/),
    ).toBeVisible();
    expect(envois).toEqual([]);
  });

  test('après un refus en cours de route, le second envoi ne rejoue que le reste', async () => {
    enConducteur();
    server.use(
      recevoir('put', '/conducteurs/5/edit/', ({ numero_permis }) =>
        numero_permis === 'PRIS'
          ? HttpResponse.json(
              {
                message: 'Invalide',
                extra: {
                  fields: { numero_permis: ['Permis déjà enregistré.'] },
                },
              },
              { status: 400 },
            )
          : mockDriver1,
      ),
    );
    const user = await afficher('DOCTEUR', IDENTITE);
    await screen.findByText('SN-00001');
    await user.click(bouton('Modifier'));
    await user.type(screen.getByRole('textbox', { name: /^Nom/ }), 'X');
    const permis = screen.getByRole('textbox', { name: /^N° de permis/ });
    await user.clear(permis);
    await user.type(permis, 'PRIS');
    await user.click(bouton('Enregistrer'));

    expect(await screen.findByText('Permis déjà enregistré.')).toBeVisible();
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Fiche enregistrée en partie' }),
    );
    envois = [];
    await user.type(permis, '2');
    await user.click(bouton('Enregistrer'));
    await waitFor(() =>
      expect(envois).toEqual([
        ['put /conducteurs/5/edit/', { numero_permis: 'PRIS2' }],
      ]),
    );
  });

  test('sans permis : « Ajouter un permis » ouvre la saisie, rien de choisi', async () => {
    const user = await afficher('DOCTEUR', IDENTITE);
    expect(await screen.findByText('Pas de permis enregistré')).toBeVisible();
    await user.click(
      await screen.findByRole('button', { name: 'Ajouter un permis' }),
    );
    expect(
      screen.getByRole('combobox', { name: /^Type de permis/ }),
    ).toHaveDisplayValue('Choisir…');
    await user.click(bouton('Enregistrer'));
    expect(
      await screen.findByText('Écrivez le numéro de permis.'),
    ).toBeVisible();
    await user.click(bouton('Annuler'));
    expect(await screen.findByText('Pas de permis enregistré')).toBeVisible();
    expect(envois).toEqual([]);
  });

  test('pas de permis proposé avant 18 ans', async () => {
    patient = {
      ...patient,
      date_de_naissance: `${new Date().getFullYear() - 17}-12-31`,
    };
    await afficher('DOCTEUR', IDENTITE);
    await region('État civil et contact');
    expect(screen.queryByText(/permis/)).not.toBeInTheDocument();
  });

  test('« Retirer le statut » se fait sur place, motif facultatif', async () => {
    enConducteur();
    server.use(
      recevoir(
        'post',
        '/depistage/patients/1/retirer-statut-conducteur/',
        () => {
          driver = null;
          return { id: 1, is_adult: true };
        },
      ),
    );
    const user = await afficher('TECHNICIEN', IDENTITE);
    await screen.findByText('SN-00001');
    await user.click(
      await screen.findByRole('button', { name: 'Retirer le statut' }),
    );
    await user.click(bouton('Retirer le statut'));
    await waitFor(() =>
      expect(envois).toEqual([
        [
          'post /depistage/patients/1/retirer-statut-conducteur/',
          { motif: '' },
        ],
      ]),
    );
    expect(await screen.findByText('Statut conducteur retiré')).toBeVisible();
  });

  test.each<[Role, boolean]>([
    ['DOCTEUR', true],
    ['TECHNICIEN', false],
  ])('statut retiré : %s peut le rendre = %s', async (role, peut) => {
    enStatutRetire();
    server.use(
      recevoir('post', '/conducteurs/5/restore/', () => {
        driver = { ...mockDriver1, id: 5 };
        return driver;
      }),
    );
    const user = await afficher(role, IDENTITE);
    expect(
      await screen.findByText('Le dossier est archivé ; il revient tel quel.'),
    ).toBeVisible();
    if (!peut) {
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Rendre le statut' }),
        ).not.toBeInTheDocument(),
      );
      return;
    }
    await user.click(
      await screen.findByRole('button', { name: 'Rendre le statut' }),
    );
    expect(await screen.findByText('SN-00001')).toBeVisible();
  });

  test('un dossier illisible ne se lit pas « pas de permis »', async () => {
    enConducteur();
    server.use(
      http.get(
        url('/conducteurs/:id/'),
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await afficher('DOCTEUR', IDENTITE);
    expect(
      await screen.findByText("Le dossier de conduite n'a pas pu être chargé."),
    ).toBeVisible();
    expect(screen.queryByText(/Pas de permis/)).not.toBeInTheDocument();
  });
});
