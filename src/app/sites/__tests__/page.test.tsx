import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Site } from '@/features/sites/types';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import SitesPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const API = `${env.API_URL}/depistage/sites/`;

let sites: Site[];
let ecritures: { appel: string; corps: unknown }[];

const noter = async (request: Request) => {
  const texte = await request.text();
  ecritures.push({
    appel: `${request.method} ${new URL(request.url).pathname}`,
    corps: texte ? JSON.parse(texte) : null,
  });
};
const annonces = () =>
  useNotifications.getState().notifications.map(({ title }) => title);

beforeEach(() => {
  seConnecter('STAFF');
  useNotifications.setState({ notifications: [] });
  ecritures = [];
  sites = [
    { id: 1, libelle: 'Étoile', code: 'ETO', is_active: true },
    { id: 2, libelle: 'Rivage', code: 'RIV', is_active: true },
    { id: 3, libelle: 'Colline', code: 'COL', is_active: false },
  ];
  server.use(
    http.get(API, () =>
      HttpResponse.json({
        count: sites.length,
        next: null,
        previous: null,
        results: sites,
      }),
    ),
    http.get(`${API}:id/`, ({ params }) =>
      HttpResponse.json({
        ...sites.find(({ id }) => id === Number(params.id)),
        adresse: '4 rue Essai',
      }),
    ),
    http.post(API, async ({ request }) => {
      await noter(request);
      return HttpResponse.json(sites[0], { status: 201 });
    }),
    http.patch(`${API}:id/`, async ({ request }) => {
      await noter(request);
      return HttpResponse.json(sites[0]);
    }),
    http.delete(`${API}:id/`, async ({ request }) => {
      await noter(request);
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}:id/reactivate/`, async ({ request }) => {
      await noter(request);
      return HttpResponse.json(sites[2]);
    }),
  );
});

describe('Sites', () => {
  test.each(['STAFF', 'DATA_ENTRY', 'DOCTEUR', 'ADMIN', 'SUPERUSER'] as const)(
    '%s ajoute, modifie et désactive ; personne n’efface',
    async (role) => {
      seConnecter(role);
      rendrePage(<SitesPage />);
      expect(
        await screen.findByText('2 sites actifs · 1 inactif'),
      ).toBeVisible();
      for (const nom of [
        'Ajouter un site',
        'Modifier le site Étoile',
        'Désactiver le site Étoile',
        'Réactiver le site Colline',
      ]) {
        expect(screen.getByRole('button', { name: nom })).toBeEnabled();
      }
      expect(screen.queryByText(/Supprimer/)).not.toBeInTheDocument();
      // L'API ne donne pas l'adresse dans la liste : pas de colonne vide.
      expect(screen.queryByText('Adresse')).not.toBeInTheDocument();
    },
  );

  test('technicien : pas d’accès', async () => {
    seConnecter('TECHNICIEN');
    rendrePage(<SitesPage />);
    await waitFor(() =>
      expect(screen.queryByText(/Vérification/)).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Sites de dépistage')).not.toBeInTheDocument();
  });

  test('cherche par nom sans accent, ou par code', async () => {
    const user = rendrePage(<SitesPage />);
    const champ = await screen.findByLabelText('Chercher un site');
    await screen.findByText('Étoile');
    await user.type(champ, 'etoi');
    expect(screen.getByText('Étoile')).toBeVisible();
    expect(screen.queryByText('Rivage')).not.toBeInTheDocument();
    await user.clear(champ);
    await user.type(champ, 'zzz');
    expect(screen.getByText('Aucun site ne correspond.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Tout afficher' }));
    expect(screen.getByText('Rivage')).toBeVisible();
  });

  test('ajout : code tapé à la main, doublons nommés, envoi en majuscules', async () => {
    const user = rendrePage(<SitesPage />);
    await screen.findByText('Étoile');
    await user.click(screen.getByRole('button', { name: 'Ajouter un site' }));
    const fenetre = await screen.findByRole('dialog');
    const ajouter = within(fenetre).getByRole('button', { name: 'Ajouter' });
    const nom = within(fenetre).getByLabelText(/^Nom/);
    const code = within(fenetre).getByLabelText(/^Code/);

    await user.click(ajouter);
    expect(within(fenetre).getByText('Écrivez le nom du site.')).toBeVisible();
    expect(within(fenetre).getByText('Écrivez le code du site.')).toBeVisible();

    await user.type(nom, 'Nouveau');
    expect(code).toHaveValue('');
    await user.type(code, 'col');
    expect(
      within(fenetre).getByText('Ce code est déjà pris par Colline (inactif).'),
    ).toBeVisible();
    await user.click(ajouter);
    expect(ecritures).toEqual([]);

    await user.clear(code);
    await user.type(code, 'nou');
    await user.click(ajouter);
    await waitFor(() => expect(annonces()).toEqual(['Site ajouté']));
    expect(ecritures).toEqual([
      {
        appel: 'POST /depistage/sites/',
        corps: { libelle: 'Nouveau', code: 'NOU', adresse: '' },
      },
    ]);
  });

  test('modifier garde l’adresse que la liste n’a pas', async () => {
    const user = rendrePage(<SitesPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Modifier le site Étoile' }),
    );
    const fenetre = await screen.findByRole('dialog', {
      name: 'Modifier le site',
    });
    expect(await within(fenetre).findByLabelText(/^Adresse/)).toHaveValue(
      '4 rue Essai',
    );
    await user.type(within(fenetre).getByLabelText(/^Nom/), ' B');
    await user.click(
      within(fenetre).getByRole('button', { name: 'Enregistrer' }),
    );
    await waitFor(() =>
      expect(ecritures).toEqual([
        {
          appel: 'PATCH /depistage/sites/1/',
          corps: { libelle: 'Étoile B', code: 'ETO', adresse: '4 rue Essai' },
        },
      ]),
    );
  });

  test('désactiver demande confirmation ; réactiver se fait d’un clic', async () => {
    const user = rendrePage(<SitesPage />);
    const desactiver = await screen.findByRole('button', {
      name: 'Désactiver le site Rivage',
    });
    await user.click(desactiver);
    await user.click(await screen.findByRole('button', { name: 'Non' }));
    expect(ecritures).toEqual([]);

    await user.click(desactiver);
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Désactiver',
      }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual([
        'Rivage désactivé : il sort des listes, ses examens restent',
      ]),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Réactiver le site Colline' }),
    );
    await waitFor(() =>
      expect(ecritures.map(({ appel }) => appel)).toEqual([
        'DELETE /depistage/sites/2/',
        'POST /depistage/sites/3/reactivate/',
      ]),
    );
  });

  test('panne : le dit et propose de réessayer', async () => {
    server.use(http.get(API, () => new HttpResponse(null, { status: 500 })));
    rendrePage(<SitesPage />);
    expect(
      await screen.findByText("Les sites n'ont pas pu être chargés."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
});
