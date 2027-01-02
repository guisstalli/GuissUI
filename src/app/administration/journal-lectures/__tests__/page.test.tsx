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
import { screen, waitFor } from '@/testing/test-utils';

import AdministrationJournalLecturesPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const lecture = (id: number, surcharge: Record<string, unknown> = {}) => ({
  id,
  created_at: '2026-10-26T09:10:00Z',
  user_id: 2,
  user_email: 'awa@exemple.test',
  role: 'TECHNICIEN',
  object_type: 'patient',
  object_id: 1042,
  patient_id: 1042,
  patient_nom: 'Modèle',
  patient_prenom: 'Aïcha',
  ...surcharge,
});

let recues: Record<string, string>[];
let lignes: unknown[];

beforeEach(() => {
  recues = [];
  lignes = [
    lecture(1),
    lecture(2, {
      object_type: 'examen_child',
      user_id: null,
      user_email: '',
      role: 'DOCTEUR',
    }),
  ];
});

function afficher(role: Role = 'ADMIN') {
  seConnecter(role);
  server.use(
    // Le compte est passé médecin depuis : la ligne garde le rôle d'alors.
    listeDesComptes([compteDeTest(2, 'DOCTEUR', 'Awa')]),
    http.get(`${env.API_URL}/logs/reads/`, ({ request }) => {
      recues.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(pageDeTest(lignes));
    }),
  );
  return rendrePage(<AdministrationJournalLecturesPage />);
}

describe('Journal des lectures', () => {
  test.each(['ADMIN', 'SUPERUSER'] as Role[])(
    '%s lit qui a ouvert quel dossier, patient compris',
    async (role) => {
      afficher(role);
      await screen.findByText('Awa Essai');
      const [une, deux] = screen.getAllByRole('listitem');
      expect(une).toHaveTextContent(
        /Awa Essai technicien a ouvert la fiche Dossier patient Aïcha Modèle/,
      );
      expect(deux).toHaveTextContent(
        /Compte supprimé médecin a ouvert l'examen Examen enfant/,
      );
      expect(screen.queryByText(/1042/)).not.toBeInTheDocument();
      expect(
        screen.getByText(/En ajout seul : personne ne peut modifier/),
      ).toBeVisible();
    },
  );

  test("ce que l'API n'enregistre pas n'est pas montré", async () => {
    afficher();
    await screen.findByText('Awa Essai');
    expect(
      screen.queryByText(/Canal|Adresse IP|Exports|Partages|Questions/),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['awa', { user_id: '2' }],
    ['conducteur', { object_type: 'driver' }],
    [
      '26/10/2026',
      { date_from: '2026-10-26T00:00:00', date_to: '2026-10-26T23:59:59' },
    ],
  ])('« %s » filtre au serveur', async (texte, filtre) => {
    const user = afficher();
    await screen.findByText('Awa Essai');
    await user.type(screen.getByRole('searchbox'), texte);
    await waitFor(() => expect(recues.at(-1)).toMatchObject(filtre));
  });

  test("un nom de patient ne se cherche pas : l'écran ne rend pas tout", async () => {
    const user = afficher();
    await screen.findByText('Awa Essai');
    expect(screen.getByPlaceholderText('Personne ou date')).toBeVisible();
    await user.type(screen.getByRole('searchbox'), 'Aïcha');
    expect(
      await screen.findByText('Aucune ligne ne correspond.'),
    ).toBeVisible();
  });

  test.each([
    [
      'en échec',
      () => new HttpResponse(null, { status: 500 }),
      /n'a pas pu être chargée/,
    ],
    [
      'en attente',
      () => new Promise<never>(() => undefined),
      /se charge encore/,
    ],
  ])(
    'liste des comptes %s : ne conclut pas qu’il n’y a rien',
    async (_, reponse, dit) => {
      const user = afficher();
      server.use(http.get(`${env.API_URL}/users/`, reponse));
      await screen.findAllByRole('listitem');
      await user.type(screen.getByRole('searchbox'), 'awa');
      expect(
        await screen.findByText(/La recherche par personne est indisponible/),
      ).toHaveTextContent(dit);
      expect(
        screen.queryByText('Aucune ligne ne correspond.'),
      ).not.toBeInTheDocument();
    },
  );

  test('lecteur par un groupe, sans la liste des comptes : le dit', async () => {
    const user = afficher('DOCTEUR');
    server.use(
      http.get(`${env.API_URL}/users/me/capabilities/`, () =>
        HttpResponse.json({
          capabilities: ['logs.reads.view'],
          is_superuser: false,
        }),
      ),
    );
    await screen.findAllByRole('listitem');
    await user.type(screen.getByRole('searchbox'), 'awa');
    expect(
      await screen.findByText(/La recherche par personne est indisponible/),
    ).toHaveTextContent('votre compte ne lit pas la liste des comptes');
  });

  test('un journal vide le dit', async () => {
    lignes = [];
    afficher();
    expect(
      await screen.findByText('Aucune lecture enregistrée.'),
    ).toBeVisible();
  });

  test('un échec ne se lit pas comme un journal vide', async () => {
    afficher();
    server.use(
      http.get(
        `${env.API_URL}/logs/reads/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Il n'est pas vide pour autant",
    );
    expect(
      screen.queryByText('Aucune lecture enregistrée.'),
    ).not.toBeInTheDocument();
  });

  test('sans le droit, rien ne se charge', async () => {
    afficher('DOCTEUR');
    expect(
      await screen.findByText(/« Lire le journal des lectures »/),
    ).toBeVisible();
    expect(recues).toEqual([]);
  });
});
