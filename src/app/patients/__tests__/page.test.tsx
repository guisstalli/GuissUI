import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  mockPatient1,
  mockPatient2,
  mockPatientChild,
  patientsHandlers,
} from '@/testing/mocks/handlers/patients';
import { sitesHandlers } from '@/testing/mocks/handlers/sites';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import PatientsPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    headerActions,
  }: {
    children: React.ReactNode;
    headerActions?: React.ReactNode;
  }) => (
    <>
      {headerActions}
      {children}
    </>
  ),
}));

const LISTE = `${env.API_URL}/depistage/patients/`;
const TOUS = [mockPatient1, mockPatient2, mockPatientChild];

/** Requêtes de la liste seule : celles des tuiles demandent une seule ligne. */
let demandes: URLSearchParams[];
const servir = (total?: number) =>
  http.get(LISTE, ({ request }) => {
    const params = new URL(request.url).searchParams;
    if (params.get('limit') !== '1') demandes.push(params);
    const mots = params.get('search')?.toLowerCase();
    const results = TOUS.filter(
      (p) =>
        (!mots || p.full_name.toLowerCase().includes(mots)) &&
        (!params.has('is_driver') ||
          String(Boolean(p.has_driver)) === params.get('is_driver')) &&
        (!params.has('is_adult') ||
          String(p.is_adult) === params.get('is_adult')),
    );
    return HttpResponse.json({
      count: total ?? results.length,
      next: null,
      previous: null,
      results,
    });
  });
const derniere = () => Object.fromEntries(demandes[demandes.length - 1]);

function afficher(adresse = '/patients', role: Role = 'DOCTEUR') {
  seConnecter(role);
  allerVers(adresse);
  return rendrePage(<PatientsPage />);
}
const tuile = (nom: RegExp) => screen.getByRole('button', { name: nom });

beforeEach(() => {
  demandes = [];
  server.use(servir(), ...patientsHandlers, ...sitesHandlers);
});

describe('Patients — une seule liste', () => {
  test("s'ouvre sur les adultes, conducteurs à part", async () => {
    afficher();
    expect(
      await screen.findByRole('link', { name: 'Aminata Diallo' }),
    ).toHaveAttribute('href', '/patients/1');
    expect(screen.queryByText('Oumar Ndiaye')).not.toBeInTheDocument();
    expect(tuile(/Adultes/)).toHaveAttribute('aria-pressed', 'true');
    expect(derniere()).toEqual({
      is_adult: 'true',
      is_driver: 'false',
      limit: '12',
      offset: '0',
    });
  });

  test('chaque tuile filtre la liste et garde le choix dans l’adresse', async () => {
    const user = afficher();
    await screen.findByText('Aminata Diallo');
    await user.click(tuile(/Conducteurs/));

    expect(await screen.findByText('Oumar Ndiaye')).toBeVisible();
    expect(derniere()).toMatchObject({ is_driver: 'true' });
    expect(tuile(/Conducteurs/)).toHaveAttribute('aria-pressed', 'true');

    await user.click(tuile(/Enfants/));
    expect(await screen.findByText('Fatou Sow')).toBeVisible();
    expect(derniere()).toMatchObject({ is_adult: 'false' });
  });

  test.each([
    ['/patients?type=conducteur', 'Oumar Ndiaye'],
    ['/patients?type=child', 'Fatou Sow'],
  ])('ouvre %s sur la bonne liste', async (adresse, nom) => {
    afficher(adresse);
    expect(await screen.findByText(nom)).toBeVisible();
  });

  test('une ligne dit le type et masque le téléphone', async () => {
    afficher();
    const ligne = await screen.findByRole('row', { name: /Aminata Diallo/ });
    expect(within(ligne).getByText('Adulte')).toBeVisible();
    expect(within(ligne).getByText('77 … 01')).toBeVisible();
    expect(ligne).not.toHaveTextContent('100 00 01');
    expect(ligne).not.toHaveTextContent('PAT-2026-001');
  });
});

describe('Patients — recherche', () => {
  test('porte sur les trois types à la fois, sans tuile choisie', async () => {
    const user = afficher();
    await screen.findByText('Aminata Diallo');
    await user.type(screen.getByRole('searchbox'), 'ndiaye');

    const ligne = await screen.findByRole('row', { name: /Oumar Ndiaye/ });
    expect(within(ligne).getByText('Conducteur')).toBeVisible();
    expect(derniere()).toEqual({
      search: 'ndiaye',
      limit: '12',
      offset: '0',
    });
    expect(tuile(/Adultes/)).toHaveAttribute('aria-pressed', 'false');
  });

  test('dit quand personne ne correspond', async () => {
    const user = afficher();
    await screen.findByText('Aminata Diallo');
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(
      await screen.findByText('Aucun patient ne correspond à « zzz ».'),
    ).toBeVisible();
  });
});

describe('Patients — pages', () => {
  test('douze lignes par page, et la suivante se demande au bon endroit', async () => {
    server.use(servir(30));
    const user = afficher();
    expect(await screen.findByText('Page 1 sur 3')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Suivant' }));
    await waitFor(() => expect(derniere()).toMatchObject({ offset: '12' }));
  });
});

describe('Patients — échecs', () => {
  test('une liste en échec ne passe pas pour une liste vide', async () => {
    server.use(http.get(LISTE, () => new HttpResponse(null, { status: 500 })));
    afficher();
    expect(
      await screen.findByText("Les patients n'ont pas pu être chargés."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
    expect(screen.queryByText(/Aucune fiche/)).not.toBeInTheDocument();
    expect(screen.getAllByText('indisponible')).toHaveLength(3);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });
});

describe('Patients — corbeille et droits', () => {
  test('la mise à la corbeille se confirme au-dessus du tableau', async () => {
    const supprimes: string[] = [];
    server.use(
      http.delete(`${LISTE}:id/delete/`, ({ params }) => {
        supprimes.push(String(params.id));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = afficher();
    const poubelle = await screen.findByRole('button', {
      name: 'Mettre la fiche de Aminata Diallo à la corbeille',
    });
    await user.click(poubelle);
    const question = screen.getByRole('alertdialog', {
      name: 'Mettre la fiche de Aminata Diallo à la corbeille ?',
    });
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(supprimes).toEqual([]);

    await user.click(poubelle);
    await user.click(
      screen.getByRole('button', { name: 'Mettre à la corbeille' }),
    );
    await waitFor(() => expect(supprimes).toEqual(['1']));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
  });

  test.each<[Role, boolean]>([
    ['DOCTEUR', true],
    ['STAFF', true],
    ['DATA_ENTRY', true],
    ['SUPERUSER', true],
    ['TECHNICIEN', false],
  ])('%s : corbeille = %s, et crée un patient', async (role, corbeille) => {
    afficher('/patients', role);
    await screen.findByText('Aminata Diallo');
    expect(
      screen.getByRole('button', { name: 'Nouveau patient' }),
    ).toBeVisible();
    expect(screen.queryAllByRole('link', { name: 'Corbeille' })).toHaveLength(
      corbeille ? 1 : 0,
    );
    expect(
      screen.queryAllByRole('button', { name: /à la corbeille$/ }),
    ).toHaveLength(corbeille ? 1 : 0);
  });

  test("l'ADMIN, sans accès aux dossiers, n'en voit aucun", async () => {
    afficher('/patients', 'ADMIN');
    expect(
      await screen.findByText("Vous n'avez pas accès à cette page"),
    ).toBeVisible();
    expect(screen.queryByText('Aminata Diallo')).not.toBeInTheDocument();
    expect(demandes).toHaveLength(0);
  });

  test('« Nouveau patient » ouvre la fenêtre', async () => {
    const user = afficher();
    await screen.findByText('Aminata Diallo');
    await user.click(screen.getByRole('button', { name: 'Nouveau patient' }));
    expect(
      await screen.findByRole('dialog', { name: 'Nouveau patient' }),
    ).toBeVisible();
  });
});
