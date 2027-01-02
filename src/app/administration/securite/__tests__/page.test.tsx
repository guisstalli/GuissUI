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

import AdministrationSecurityPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const evenement = (
  id: number,
  event: string,
  surcharge: Record<string, unknown> = {},
) => ({
  id,
  event,
  event_display: `Libellé ${event}`,
  user_id: 2,
  user_email: 'awa@exemple.test',
  ip_address: '192.0.2.10',
  metadata: {},
  created_at: '2026-10-26T08:05:00Z',
  ...surcharge,
});
const echec = (id: number, ip: string) =>
  evenement(id, 'LOGIN_FAILED', {
    user_id: null,
    user_email: null,
    ip_address: ip,
    metadata: { email_attempted: 'a***@exemple.test' },
  });

let recues: Record<string, string>[];
/** Pages rendues par l'API, selon le décalage demandé. */
let pages: Record<string, unknown[]>;

beforeEach(() => {
  recues = [];
  pages = {
    '0': [
      echec(1, '192.0.2.1'),
      echec(2, '192.0.2.2'),
      echec(3, '192.0.2.3'),
      evenement(4, 'LOGIN'),
      evenement(5, 'PATIENT_READ'),
      evenement(6, 'ACCOUNT_DEACTIVATED', {
        metadata: { performed_by: 'dior@exemple.test' },
      }),
      evenement(7, 'ROLE_CHANGED', {
        metadata: {
          performed_by: 'dior@exemple.test',
          ancien: 'STAFF',
          nouveau: 'TECHNICIEN',
        },
      }),
      evenement(8, 'ACCESS_DENIED', {
        metadata: { path: '/api/exemple/', method: 'GET' },
      }),
      evenement(9, 'NOUVEAU_CODE'),
    ],
  };
});

function afficher(role: Role = 'ADMIN') {
  seConnecter(role);
  server.use(
    listeDesComptes([
      compteDeTest(2, 'STAFF', 'Awa'),
      compteDeTest(5, 'ADMIN', 'Dior'),
    ]),
    http.get(`${env.API_URL}/users/security-audit/`, ({ request }) => {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      recues.push(params);
      const suite = String(
        Number(params.offset) + (pages[params.offset]?.length ?? 0),
      );
      return HttpResponse.json({
        ...pageDeTest(pages[params.offset] ?? []),
        next: suite in pages && suite !== params.offset ? 'suite' : null,
      });
    }),
  );
  return rendrePage(<AdministrationSecurityPage />);
}

describe('Journal de sécurité', () => {
  test.each(['ADMIN', 'SUPERUSER'] as Role[])(
    '%s lit des phrases, sans les dossiers lus',
    async (role) => {
      afficher(role);
      await screen.findByText(/a ouvert une session/);
      await screen.findAllByText('Dior Essai');
      const lignes = screen
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent?.replace(/\s+/g, ' '));
      expect(lignes).toHaveLength(6);
      expect(lignes[0]).toContain(
        "Inconnu n'a pas pu se connecter (a***@exemple.test), 3 fois",
      );
      expect(lignes[1]).toContain('Awa Essai accueil a ouvert une session');
      expect(lignes[2]).toContain(
        'Dior Essai administrateur a désactivé le compte de Awa Essai',
      );
      expect(lignes[3]).toContain(
        'a changé le rôle de Awa Essai : Accueil, puis Technicien',
      );
      expect(lignes[4]).toContain("Awa Essai accueil n'a pas eu accès");
      expect(lignes[5]).toContain('Libellé NOUVEAU_CODE');
      expect(screen.queryByText(/PATIENT_READ/)).not.toBeInTheDocument();
      expect(
        screen.getByRole('link', {
          name: 'Dossiers lus : journal des lectures',
        }),
      ).toHaveAttribute('href', '/administration/journal-lectures');
    },
  );

  test("l'adresse IP et les détails sont derrière un clic, jamais en code brut", async () => {
    const user = afficher();
    const boutons = await screen.findAllByRole('button', { name: /^Détails/ });
    expect(screen.queryByText('192.0.2.1')).not.toBeInTheDocument();
    await user.click(boutons[0]);
    // Les trois échecs regroupés gardent chacun leur adresse.
    for (const ip of ['192.0.2.1', '192.0.2.2', '192.0.2.3']) {
      expect(screen.getByText(ip)).toBeVisible();
    }
    await user.click(boutons[4]);
    expect(screen.getByText('Adresse demandée')).toBeVisible();
    expect(screen.getByText('/api/exemple/')).toBeVisible();
    expect(screen.queryByText(/[{}]/)).not.toBeInTheDocument();
  });

  test("les lectures ôtées, on avance jusqu'à trouver des lignes", async () => {
    pages = {
      '0': [evenement(1, 'PATIENT_READ'), evenement(2, 'EXAMEN_READ')],
      '2': [evenement(3, 'LOGOUT')],
    };
    afficher();
    expect(await screen.findByText(/a fermé sa session/)).toBeVisible();
    expect(recues.map(({ offset }) => offset)).toEqual(['0', '2']);
  });

  test("« Voir la suite » reprend où l'on s'est arrêté", async () => {
    pages = {
      '0': Array.from({ length: 25 }, (_, n) => evenement(n + 1, 'LOGIN')),
      '25': [evenement(25, 'LOGIN'), evenement(26, 'LOGOUT')],
    };
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Voir la suite' }),
    );
    expect(await screen.findByText(/a fermé sa session/)).toBeVisible();
    // Le 25, rendu deux fois par l'API, ne se montre qu'une fois.
    expect(screen.getAllByRole('listitem')).toHaveLength(26);
    expect(
      screen.queryByRole('button', { name: 'Voir la suite' }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['awa', { user_id: '2' }],
    ['rôle changé', { event: 'ROLE_CHANGED' }],
    ['26/10/2026', { date_from: '2026-10-26T00:00:00' }],
  ])('« %s » filtre au serveur', async (texte, filtre) => {
    const user = afficher();
    await screen.findAllByRole('listitem');
    await user.type(screen.getByRole('searchbox'), texte);
    await waitFor(() => expect(recues.at(-1)).toMatchObject(filtre));
  });

  test('un texte qui ne désigne rien ne rend pas le journal entier', async () => {
    const user = afficher();
    await screen.findAllByRole('listitem');
    await user.type(screen.getByRole('searchbox'), 'zzz');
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

  test('un journal vide le dit', async () => {
    pages = {};
    afficher();
    expect(
      await screen.findByText('Aucun événement enregistré.'),
    ).toBeVisible();
  });

  test('un échec ne se lit pas comme un journal vide', async () => {
    afficher();
    server.use(
      http.get(
        `${env.API_URL}/users/security-audit/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Il n'est pas vide pour autant",
    );
  });

  test('sans le droit, rien ne se charge', async () => {
    afficher('TECHNICIEN');
    expect(
      await screen.findByText(/journaux de sécurité et des modifications/),
    ).toBeVisible();
    expect(recues).toEqual([]);
  });
});
