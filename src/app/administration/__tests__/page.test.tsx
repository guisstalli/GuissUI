import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  compteDeTest,
  listeDesComptes,
  pageDeTest,
} from '@/testing/comptes-de-test';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';
import { aujourdhui, dateLongue, plusJours } from '@/utils/dates-fr';

import { VueEnsemble } from '../vue/vue-ensemble';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <>
      <h1>{title}</h1>
      {children}
    </>
  ),
}));

const jour = aujourdhui();
const tableau = {
  users: { total: 8, active: 7, inactive: 1, by_role: [] },
  activity: {
    examens_window: 64,
    examens_per_day: [
      { date: '2026-10-25', adultes: 40, enfants: 4 },
      { date: '2026-10-26', adultes: 12, enfants: 8 },
    ],
  },
  sites_activity: [
    { key: 'a', label: 'Site A', count: 41 },
    { key: 'b', label: 'Site B', count: 23 },
  ],
  ai_traffic: {
    runs_window: 30,
    cost_usd_window: 3.4,
    runs_per_day: [
      { date: '2026-10-25', runs: 21 },
      { date: '2026-10-26', runs: 9 },
    ],
  },
  security: { login_failed_7d: 3, access_denied_7d: 2 },
};
const regle = (code: string, gravite: string, nombre: number) => ({
  code,
  famille: 'examens',
  libelle: `Règle ${code}`,
  gravite,
  explication: '',
  nombre,
});

let recues: { chemin: string; params: Record<string, string> }[];
/** Chemins en panne. */
let pannes: string[];
beforeEach(() => {
  recues = [];
  pannes = [];
});

function afficher(role: Role = 'ADMIN', compteLesEchecs = true) {
  seConnecter(role);
  const reponses: Record<string, (params: Record<string, string>) => unknown> =
    {
      '/health/': () => ({ status: 'ok' }),
      '/health/ready/': () => ({ status: 'ok' }),
      '/reglages/': () => ({
        metier: [{ cle: 'agent_plafond_depense_mensuelle_usd', valeur: 100 }],
        secrets: [
          { cle: 'a', configure: true },
          { cle: 'b', configure: false },
        ],
      }),
      '/analytics/admin-dashboard/': () => tableau,
      '/users/security-audit/': ({ event }) =>
        pageDeTest([], event === 'LOGIN_FAILED' ? 5 : 4),
      '/logs/reads/': () => pageDeTest([], 312),
      '/rendez-vous/statistiques/': ({ date }) => ({
        en_attente: date === plusJours(jour, 2) ? 9 : 0,
        confirme: date === jour ? 3 : 0,
        present: date === jour ? 2 : 0,
        absent: 0,
        annule: 50,
      }),
      '/rendez-vous/jours-fermes/': () => [
        { id: 1, date: plusJours(jour, -3) },
        { id: 2, date: plusJours(jour, 10) },
        { id: 3, date: plusJours(jour, 4) },
      ],
      '/analytics/qualite/nettoyage/historique/': () => [
        {
          declencheur: 'manuel',
          lance_le: '2026-10-28T05:00:00Z',
          statut: 'applique',
        },
        {
          declencheur: 'automatique',
          lance_le: '2026-10-26T05:00:00Z',
          statut: 'echoue',
        },
      ],
      '/operations/lots/': () => [
        { id: 1, statut: 'defait', created: new Date().toISOString() },
        { id: 2, statut: 'applique', created: new Date().toISOString() },
        { id: 3, statut: 'applique', created: '2020-01-01T00:00:00Z' },
      ],
      '/agent-channels/messages/': ({ status }) => ({
        count: { delivered: 40, failed: 2, rejected: 1 }[status],
        results: [],
      }),
      '/agent-channels/senders/': () => [
        {
          id: 1,
          channel: 'whatsapp',
          identifier: '+221770000002',
          user_id: 2,
          user_email: 'awa@exemple.test',
          can_chat: true,
          can_trigger_actions: false,
          conversation_id: null,
          approved_by_email: null,
          confirmed: false,
          created_at: '2026-10-26T05:00:00Z',
        },
      ],
      '/analytics/qualite/': () => [
        regle('mineure', 'mineure', 30),
        regle('vide', 'critique', 0),
        regle('grave', 'critique', 4),
      ],
    };
  server.use(
    listeDesComptes([
      compteDeTest(1, 'ADMIN', 'Moi'),
      compteDeTest(2, 'STAFF', 'Awa'),
      compteDeTest(3, 'STAFF', 'Binta', { is_active: false }),
      compteDeTest(4, 'STAFF', 'Parti', {
        email: 'deleted-4@deleted.invalid',
        is_active: false,
      }),
    ]),
    ...Object.entries(reponses).map(([chemin, repondre]) =>
      http.get(`${env.API_URL}${chemin}`, ({ request }) => {
        const params = Object.fromEntries(new URL(request.url).searchParams);
        recues.push({ chemin, params });
        return pannes.includes(chemin)
          ? HttpResponse.json(
              { status: 'unavailable' },
              { status: chemin.startsWith('/health') ? 503 : 500 },
            )
          : HttpResponse.json(repondre(params) as object);
      }),
    ),
  );
  return rendrePage(<VueEnsemble compteLesEchecs={compteLesEchecs} />);
}
const carte = (name: string) => screen.findByRole('region', { name });
const paramsDe = (chemin: string) =>
  recues.filter((r) => r.chemin === chemin).map(({ params }) => params);

describe("Vue d'ensemble", () => {
  test("l'état du service d'abord, avec ce que l'API sait dire", async () => {
    afficher();
    const etat = await carte('État du service');
    await waitFor(() =>
      expect(etat).toHaveTextContent(
        /API Répond.*Base de données et Redis Répond.*1 sur 2 configurés/,
      ),
    );
    expect(screen.getAllByRole('region')[0]).toBe(etat);
    expect(screen.queryByText(/À instrumenter/)).not.toBeInTheDocument();
  });

  test('une base en panne se voit, sans faire tomber le reste', async () => {
    pannes = ['/health/ready/'];
    afficher();
    const etat = within(await carte('État du service'));
    expect(await etat.findByText('Ne répond pas')).toBeVisible();
    expect(await screen.findByText('64')).toBeVisible();
  });

  test('quatre chiffres sur 7 jours, chacun avec sa période', async () => {
    afficher();
    expect(
      await screen.findByRole('link', {
        name: /3 Connexions échouées.*5 la semaine d'avant · 2 accès refusés/,
      }),
    ).toHaveAttribute('href', '/administration/securite');
    expect(
      screen.getByRole('link', { name: /7 sur 8 Comptes actifs 1 désactivé$/ }),
    ).toHaveAttribute('href', '/admin/utilisateurs');
    expect(screen.getByText(/Site A 41 · Site B 23/)).toBeVisible();
    // Le mois n'est pas connu : le chiffre dit 7 jours, le plafond dit mois.
    expect(
      screen.getByRole('link', {
        name: /3,4 \$ Dépense IA 7 derniers jours · plafond du mois 100 \$/,
      }),
    ).toBeVisible();
    expect(paramsDe('/analytics/admin-dashboard/')).toEqual([{ days: '7' }]);
  });

  test('connexions par le compte unique : aucun faux zéro', async () => {
    afficher('ADMIN', false);
    expect(
      await screen.findByRole('link', { name: /2 Accès refusés/ }),
    ).toBeVisible();
    expect(screen.queryByText('Connexions échouées')).not.toBeInTheDocument();
  });

  test("l'agenda compte par jour, annulés exclus, sans nom de patient", async () => {
    const user = afficher();
    const agenda = within(await carte('Agenda des 7 prochains jours'));
    expect(
      await agenda.findByText(
        `Jour le plus chargé : ${dateLongue(plusJours(jour, 2))}, 9 rendez-vous. 5 jours sans rendez-vous.`,
      ),
    ).toBeVisible();
    expect(agenda.getByText('14')).toBeVisible();
    expect(
      agenda.getByText("Présents aujourd'hui").parentElement,
    ).toHaveTextContent("Présents aujourd'hui 2");
    expect(agenda.getByText(dateLongue(plusJours(jour, 4)))).toBeVisible();
    expect(paramsDe('/rendez-vous/statistiques/')).toHaveLength(7);
    await user.click(agenda.getByText('Voir en tableau'));
    expect(agenda.getAllByRole('row')).toHaveLength(8);
    expect(
      agenda.getByRole('link', { name: /Voir les rendez-vous/ }),
    ).toHaveAttribute('href', '/gestion/rendez-vous');
  });

  test('comptes actifs par rôle, et ce qui a bougé', async () => {
    afficher();
    const comptes = await carte('Comptes, droits et réglages');
    await waitFor(() => expect(comptes).toHaveTextContent('Actifs 2 sur 3'));
    expect(comptes).toHaveTextContent('Accueil 1');
    await waitFor(() =>
      expect(comptes).toHaveTextContent(
        /Changements de rôle · 7 jours 4.*Lectures de dossiers · 7 jours 312/,
      ),
    );
    expect(
      within(comptes).getByRole('link', { name: /Lectures de dossiers/ }),
    ).toHaveAttribute('href', '/administration/journal-lectures');
  });

  test('messages : des nombres, ni destinataire ni texte', async () => {
    afficher();
    const messages = await carte('Messages et canaux');
    await waitFor(() =>
      expect(messages).toHaveTextContent(
        /Non remis 2.*remises 40.*non remises 2.*inconnus.*1.*Liaisons en attente de code 1/,
      ),
    );
    expect(screen.queryByText(/221770000002/)).not.toBeInTheDocument();
    expect(paramsDe('/agent-channels/messages/')[0]).toMatchObject({
      limit: '1',
      date_from: plusJours(jour, -6),
    });
  });

  test("l'assistant : exécutions et jour le plus chargé", async () => {
    afficher();
    const assistant = await carte('Assistant IA');
    await waitFor(() =>
      expect(assistant).toHaveTextContent(
        /Exécutions 30.*Jour le plus chargé dimanche 25 octobre · 21/,
      ),
    );
  });

  test('tâches de fond : le dernier passage automatique, échec compris', async () => {
    afficher('ADMIN');
    const taches = await carte('Tâches de fond');
    await waitFor(() =>
      expect(taches).toHaveTextContent('lundi 26 octobre · en échec'),
    );
    expect(taches).not.toHaveTextContent('Réservé au super-utilisateur');
    expect(paramsDe('/operations/lots/')).toEqual([]);
  });

  test('le super-utilisateur voit les écritures des automatisations', async () => {
    afficher('SUPERUSER');
    const taches = await carte('Tâches de fond');
    await waitFor(() =>
      expect(taches).toHaveTextContent(
        /Écritures des automatisations · 7 jours 2 lots · 1 défait/,
      ),
    );
  });

  test.each([
    ['ADMIN', /lecture : le médecin et la saisie corrigent/],
    ['SUPERUSER', /vous pouvez corriger/],
  ] as [Role, RegExp][])(
    'qualité : %s, les plus graves en premier',
    async (role, phrase) => {
      afficher(role);
      const qualite = within(await carte('Qualité des données'));
      const lignes = await qualite.findAllByRole('listitem');
      expect(lignes.map(({ textContent }) => textContent)).toEqual([
        '4 Règle grave Critique',
        '30 Règle mineure Mineure',
      ]);
      expect(qualite.getByText('34')).toBeVisible();
      expect(qualite.getByText(phrase)).toBeVisible();
    },
  );

  test("un chiffre en panne n'est pas un zéro, et se recharge", async () => {
    pannes = ['/analytics/admin-dashboard/', '/logs/reads/'];
    const user = afficher();
    expect(
      await screen.findByText(/Les chiffres ne sont pas des zéros/),
    ).toBeVisible();
    const comptes = within(await carte('Comptes, droits et réglages'));
    expect(await comptes.findByRole('alert')).toHaveTextContent(
      "Ce n'est pas un zéro",
    );
    pannes = [];
    await user.click(comptes.getByRole('button', { name: 'Réessayer' }));
    expect(await comptes.findByText('312')).toBeVisible();
  });

  test.each(['STAFF', 'DOCTEUR'] as Role[])(
    '%s : accès refusé, rien ne se charge',
    async (role) => {
      afficher(role);
      expect(await screen.findByText(/« Voir la vue d'ensemble/)).toBeVisible();
      expect(recues).toEqual([]);
    },
  );
});
