import { http, HttpResponse, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, userEvent, waitFor, within } from '@/testing/test-utils';

import ArbitragesPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const api = (chemin: string) => `${env.API_URL}${chemin}`;
const arbitrage = (partiel: Record<string, unknown> = {}) => ({
  id: 7,
  jour: '2026-10-23',
  patient_id: 90,
  patient_nom: 'Awa Essai',
  examen_conserve_id: 2705,
  examen_ecarte_id: 2711,
  numero_examen_ecarte: 'EX-2711',
  type_examen: 'adulte',
  composant: 'refraction',
  champ: 'og_s',
  composant_libelle: 'Réfraction',
  champ_libelle: 'Sphère OG',
  valeur_conservee: '-0.750',
  valeur_ecartee: '-1.250',
  statut: 'en_attente',
  commentaire: null,
  decide_le: null,
  decide_par_email: null,
  ...partiel,
});

let demandes: URL[] = [];
const repondre = (corps: JsonBodyType, status = 200) =>
  server.use(
    http.get(api('/analytics/arbitrages/'), ({ request }) => {
      demandes.push(new URL(request.url));
      return HttpResponse.json(corps, { status });
    }),
  );
function ouvrir(role: Role = 'DOCTEUR') {
  seConnecter(role);
  server.use(
    http.get(api('/users/me/capabilities/'), () =>
      HttpResponse.json({
        capabilities: role === 'DOCTEUR' ? ['quality.arbitrate'] : [],
        is_superuser: role === 'SUPERUSER',
      }),
    ),
  );
  return rendrePage(<ArbitragesPage />);
}

const annonces = () =>
  useNotifications
    .getState()
    .notifications.map(({ title, message }) => `${title} : ${message}`);

beforeEach(() => {
  useNotifications.setState({ notifications: [] });
  demandes = [];
});

describe('Accès', () => {
  test.each(['DOCTEUR', 'SUPERUSER'] as const)(
    '%s : les deux valeurs, sans nom ni numéro d’examen',
    async (role) => {
      repondre([arbitrage()]);
      ouvrir(role);

      expect(
        await screen.findByRole('heading', { name: 'Réfraction, Sphère OG' }),
      ).toBeVisible();
      expect(screen.getByText('−0,750')).toBeVisible();
      expect(screen.getByText('−1,250')).toBeVisible();
      expect(screen.getByText('AE')).toBeVisible();
      expect(screen.queryByText(/Awa Essai/)).not.toBeInTheDocument();
      expect(screen.queryByText(/2711/)).not.toBeInTheDocument();
      expect(screen.queryByText(/recommand/i)).not.toBeInTheDocument();
    },
  );

  test.each(['ADMIN', 'DATA_ENTRY', 'STAFF', 'TECHNICIEN'] as const)(
    '%s : refusé, rien n’est demandé',
    async (role) => {
      repondre([arbitrage()]);
      ouvrir(role);

      expect(
        await screen.findByText("Vous n'avez pas accès à cette page"),
      ).toBeVisible();
      expect(demandes).toEqual([]);
    },
  );

  test('fermé par le serveur : un état clair', async () => {
    repondre({ detail: 'Interdit.' }, 403);
    ouvrir();

    expect(
      await screen.findByText("Cet écran n'est pas ouvert ici"),
    ).toBeVisible();
  });
});

describe('Trancher', () => {
  test.each([
    ['Garder −0,750', 'conservee'],
    ['Garder −1,250', 'remplacee'],
    ['Aucune des deux', 'ignoree'],
  ])('« %s » envoie %s', async (bouton, decision) => {
    let corps: unknown;
    repondre([arbitrage()]);
    server.use(
      http.post(
        api('/analytics/arbitrages/7/decision/'),
        async ({ request }) => {
          corps = await request.json();
          repondre([
            arbitrage({ statut: decision, decide_le: '2026-10-26T10:00:00Z' }),
          ]);
          return HttpResponse.json(arbitrage({ statut: decision }));
        },
      ),
    );
    const user = userEvent.setup();
    ouvrir();

    await user.click(await screen.findByRole('button', { name: bouton }));
    await waitFor(() => expect(corps).toEqual({ decision, commentaire: '' }));
    expect(await screen.findByText('Aucune valeur à trancher.')).toBeVisible();
  });

  test('déjà tranchée ailleurs : la liste se relit', async () => {
    repondre([arbitrage()]);
    server.use(
      http.post(api('/analytics/arbitrages/7/decision/'), () => {
        repondre([arbitrage({ statut: 'conservee' })]);
        return HttpResponse.json({}, { status: 409 });
      }),
    );
    const user = userEvent.setup();
    ouvrir();

    await user.click(
      await screen.findByRole('button', { name: 'Garder −1,250' }),
    );
    expect(await screen.findByText('Aucune valeur à trancher.')).toBeVisible();
  });

  test.each([
    ['le réseau coupé', () => HttpResponse.error()],
    ['une panne 502', () => new HttpResponse(null, { status: 502 })],
  ])('%s : ne dit pas que rien n’a changé, et relit', async (_, reponse) => {
    repondre([arbitrage()]);
    server.use(
      http.post(api('/analytics/arbitrages/7/decision/'), () => {
        repondre([arbitrage({ statut: 'remplacee' })]);
        return reponse();
      }),
    );
    const user = userEvent.setup();
    ouvrir();

    await user.click(
      await screen.findByRole('button', { name: 'Garder −1,250' }),
    );
    expect(await screen.findByText('Aucune valeur à trancher.')).toBeVisible();
    expect(annonces()).toEqual([
      'Pas de réponse du serveur : La décision est peut-être enregistrée. Vérifiez la liste avant de recommencer.',
    ]);
  });

  test('refusée : rien n’a changé, et c’est sûr', async () => {
    repondre([arbitrage()]);
    server.use(
      http.post(api('/analytics/arbitrages/7/decision/'), () =>
        HttpResponse.json({}, { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    ouvrir();

    await user.click(
      await screen.findByRole('button', { name: 'Garder −1,250' }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual([
        'Décision non enregistrée : La valeur reste à trancher : rien n’a changé dans le dossier.',
      ]),
    );
  });

  test('listes et valeurs vides se lisent', async () => {
    repondre([
      arbitrage({
        valeur_conservee: '',
        valeur_ecartee: '["ROUGEUR", "LARMOIEMENT"]',
      }),
    ]);
    ouvrir();

    expect(
      await screen.findByRole('button', { name: 'Garder vide' }),
    ).toBeVisible();
    expect(screen.getByText('ROUGEUR, LARMOIEMENT')).toBeVisible();
  });
});

describe('Tuiles', () => {
  test('tranchées : décision datée et signée, sans bouton', async () => {
    repondre([
      arbitrage(),
      arbitrage({
        id: 8,
        champ_libelle: 'Cylindre OG',
        statut: 'remplacee',
        decide_le: '2026-10-26T10:00:00Z',
        decide_par_email: 'medecin@exemple.test',
      }),
    ]);
    const user = userEvent.setup();
    ouvrir();

    await user.click(await screen.findByRole('button', { name: /Tranchées/ }));
    const ligne = screen
      .getByRole('heading', { name: 'Réfraction, Cylindre OG' })
      .closest('li') as HTMLElement;
    expect(within(ligne).getByText('−1,250 gardée')).toBeVisible();
    expect(
      within(ligne).getByText('Tranché le 26/10/2026 par medecin@exemple.test'),
    ).toBeVisible();
    expect(within(ligne).queryByRole('button')).not.toBeInTheDocument();
    // Un seul appel, toutes décisions comprises.
    expect(demandes.map(({ search }) => search)).toEqual(['?statut=']);
  });

  test('rien du tout', async () => {
    repondre([]);
    const user = userEvent.setup();
    ouvrir();

    expect(await screen.findByText('Aucune valeur à trancher.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Tranchées/ }));
    expect(
      screen.getByText('Aucune valeur tranchée pour le moment.'),
    ).toBeVisible();
  });

  test('une panne ne se lit pas « aucune valeur »', async () => {
    repondre({}, 500);
    ouvrir();

    expect(
      await screen.findByRole('button', { name: 'Réessayer' }),
    ).toBeVisible();
    expect(
      screen.queryByText('Aucune valeur à trancher.'),
    ).not.toBeInTheDocument();
  });
});
