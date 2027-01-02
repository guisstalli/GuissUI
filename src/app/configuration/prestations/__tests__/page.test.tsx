import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Prestation } from '@/features/billing/types/schemas';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import PrestationsPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const API = `${env.API_URL}/billing/prestations/`;
const prestation = (
  id: number,
  libelle: string,
  is_active: boolean,
): Prestation => ({
  id,
  libelle,
  description: '',
  prix: '5000.00',
  prix_display: '5 000 FCFA',
  is_active,
});

let prestations: Prestation[];
let ecritures: { appel: string; corps: unknown }[];

const annonces = () =>
  useNotifications.getState().notifications.map(({ title }) => title);
const noter = async ({ request }: { request: Request }) => {
  const texte = await request.text();
  ecritures.push({
    appel: `${request.method} ${new URL(request.url).pathname}`,
    corps: texte ? JSON.parse(texte) : null,
  });
  return HttpResponse.json(prestations[0] ?? {});
};

beforeEach(() => {
  seConnecter('STAFF');
  useNotifications.setState({ notifications: [] });
  ecritures = [];
  prestations = [
    prestation(1, 'Essai', true),
    prestation(2, 'Ancienne', false),
  ];
  server.use(
    http.get(API, () =>
      HttpResponse.json({
        count: prestations.length,
        next: null,
        previous: null,
        results: prestations,
      }),
    ),
    http.post(`${API}create/`, noter),
    http.put(`${API}:id/update/`, noter),
    http.delete(`${API}:id/delete/`, noter),
  );
});

describe('Prestations', () => {
  test('accueil : chaque ligne dit son prix et son état', async () => {
    rendrePage(<PrestationsPage />);
    const ligne = (await screen.findByText('Essai')).closest(
      'tr',
    ) as HTMLElement;
    expect(ligne).toHaveTextContent(/5\s000 F CFA/);
    expect(within(ligne).getByText('Proposée')).toBeVisible();
    expect(screen.getByText('Retirée')).toBeVisible();
    // On ne supprime que ce qui a déjà été retiré.
    expect(
      screen
        .getAllByRole('button', { name: /^Supprimer/ })
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Supprimer la prestation Ancienne']);
  });

  test('médecin : lit, et sait qui modifie', async () => {
    seConnecter('DOCTEUR');
    rendrePage(<PrestationsPage />);
    await screen.findByText('Essai');
    expect(screen.getByText(/l'accueil les modifie/)).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('Action')).not.toBeInTheDocument();
  });

  test('retirer, remettre, supprimer', async () => {
    const user = rendrePage(<PrestationsPage />);
    await user.click(
      await screen.findByRole('button', {
        name: 'Retirer des factures la prestation Essai',
      }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual(['Essai : retirée des nouvelles factures']),
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Remettre sur les factures la prestation Ancienne',
      }),
    );
    await waitFor(() => expect(annonces()).toHaveLength(2));
    await user.click(
      screen.getByRole('button', { name: 'Supprimer la prestation Ancienne' }),
    );
    const question = await screen.findByRole('dialog', {
      name: 'Supprimer définitivement ?',
    });
    expect(ecritures).toHaveLength(2);
    await user.click(
      within(question).getByRole('button', { name: 'Supprimer' }),
    );
    await waitFor(() =>
      expect(ecritures).toEqual([
        {
          appel: 'PUT /billing/prestations/1/update/',
          corps: { is_active: false },
        },
        {
          appel: 'PUT /billing/prestations/2/update/',
          corps: { is_active: true },
        },
        { appel: 'DELETE /billing/prestations/2/delete/', corps: null },
      ]),
    );
  });

  test('ajout : refuse un nom déjà pris et un prix à virgule', async () => {
    const user = rendrePage(<PrestationsPage />);
    await screen.findByText('Essai');
    await user.click(
      screen.getByRole('button', { name: 'Ajouter une prestation' }),
    );
    const fenetre = await screen.findByRole('dialog');
    const nom = within(fenetre).getByLabelText(/^Nom/);
    const prix = within(fenetre).getByLabelText(/^Prix/);
    const ajouter = within(fenetre).getByRole('button', { name: 'Ajouter' });
    await user.type(nom, ' essai ');
    await user.type(prix, '12,5');
    await user.click(ajouter);
    expect(
      within(fenetre).getByText('Cette prestation existe déjà.'),
    ).toBeVisible();
    expect(
      within(fenetre).getByText('Écrivez le prix en chiffres, sans virgule.'),
    ).toBeVisible();
    expect(ecritures).toEqual([]);

    await user.clear(nom);
    await user.type(nom, 'Nouvelle');
    await user.clear(prix);
    await user.type(prix, '7 500');
    await user.click(ajouter);
    await waitFor(() => expect(annonces()).toEqual(['Prestation ajoutée']));
    expect(ecritures).toEqual([
      {
        appel: 'POST /billing/prestations/create/',
        corps: { libelle: 'Nouvelle', prix: '7500', description: '' },
      },
    ]);
  });

  test('modifier : garde son propre nom, n’est pas un doublon', async () => {
    const user = rendrePage(<PrestationsPage />);
    await user.click(
      await screen.findByRole('button', {
        name: 'Modifier la prestation Essai',
      }),
    );
    const fenetre = await screen.findByRole('dialog');
    const prix = within(fenetre).getByLabelText(/^Prix/);
    expect(prix).toHaveValue('5000');
    await user.clear(prix);
    await user.type(prix, '6000');
    await user.click(
      within(fenetre).getByRole('button', { name: 'Enregistrer' }),
    );
    await waitFor(() =>
      expect(ecritures).toEqual([
        {
          appel: 'PUT /billing/prestations/1/update/',
          corps: { libelle: 'Essai', prix: '6000', description: '' },
        },
      ]),
    );
  });

  test('catalogue vide : invite à ajouter la première', async () => {
    prestations = [];
    rendrePage(<PrestationsPage />);
    expect(await screen.findByText(/Aucune prestation/)).toHaveTextContent(
      'Ajoutez la première.',
    );
  });

  test('panne : le dit et propose de réessayer', async () => {
    server.use(http.get(API, () => new HttpResponse(null, { status: 500 })));
    rendrePage(<PrestationsPage />);
    expect(
      await screen.findByText("Les prestations n'ont pas pu être chargées."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
});
