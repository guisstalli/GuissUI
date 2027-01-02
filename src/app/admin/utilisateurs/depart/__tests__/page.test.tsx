import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  compteDeTest as compte,
  listeDesComptes,
} from '@/testing/comptes-de-test';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, within } from '@/testing/test-utils';

import DepartPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const groupe = (id: number, name: string, user_ids: number[]) => ({
  id,
  name,
  description: '',
  is_system: false,
  capabilities: [],
  user_ids,
  created_at: '2026-01-15T10:00:00Z',
});
const canal = (id: number, user_id: number) => ({
  id,
  channel: 'whatsapp',
  identifier: '+221770000002',
  user_id,
  user_email: 'awa@exemple.test',
  can_chat: true,
  can_trigger_actions: false,
  conversation_id: null,
  approved_by_email: null,
  confirmed: true,
  created_at: '2026-01-15T10:00:00Z',
});

let appels: string[];
let panne: boolean;

beforeEach(() => {
  allerVers('/admin/utilisateurs/depart');
  appels = [];
  panne = false;
});

function afficher(role: Role = 'ADMIN') {
  seConnecter(role);
  const comptes = [
    compte(1, role, 'Moi'),
    compte(2, 'STAFF', 'Awa'),
    compte(3, 'DOCTEUR', 'Binta', { is_active: false }),
    compte(5, 'ADMIN', 'Dior'),
    compte(6, 'SUPERUSER', 'Elhadj'),
  ];
  let groupes = [groupe(1, 'Facturation', [2, 4]), groupe(2, 'Dictée', [3])];
  const api = env.API_URL;
  server.use(
    listeDesComptes(comptes),
    http.get(`${api}/users/permission-groups/`, () =>
      HttpResponse.json(groupes),
    ),
    http.get(`${api}/agent-channels/senders/`, () =>
      HttpResponse.json([canal(8, 2), canal(9, 3)]),
    ),
    http.patch(
      `${api}/users/:id/toggle-active/`,
      async ({ params, request }) => {
        appels.push(`compte ${params.id} ${await request.text()}`);
        return HttpResponse.json({});
      },
    ),
    http.put(
      `${api}/users/permission-groups/:id/users/`,
      async ({ params, request }) => {
        if (panne) {
          return HttpResponse.json(
            { message: 'Ce groupe est verrouillé.' },
            { status: 400 },
          );
        }
        appels.push(`groupe ${params.id} ${await request.text()}`);
        groupes = [groupe(1, 'Facturation', [4]), groupes[1]];
        return HttpResponse.json(groupes[0]);
      },
    ),
    http.delete(`${api}/agent-channels/senders/:id/`, ({ params }) => {
      appels.push(`canal ${params.id}`);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return rendrePage(<DepartPage />);
}
const etats = () =>
  within(screen.getByRole('list', { name: 'Étapes' }))
    .getAllByRole('listitem')
    .map(({ textContent }) => /(À faire|Fait|Échec)$/.exec(textContent!)?.[0]);

describe('Procédure de départ', () => {
  test.each([
    ['ADMIN', ['Awa Essai · Accueil', 'Binta Essai · Médecin · désactivé']],
    [
      'SUPERUSER',
      [
        'Awa Essai · Accueil',
        'Binta Essai · Médecin · désactivé',
        'Dior Essai · Administrateur',
      ],
    ],
  ] as [Role, string[]][])(
    '%s choisit parmi les rangs inférieurs, jamais soi-même',
    async (role, attendus) => {
      afficher(role);
      await screen.findByLabelText('Compte');
      expect(
        screen.getAllByRole('option').map(({ textContent }) => textContent),
      ).toEqual(['Choisir…', ...attendus]);
      expect(
        screen.getByText('Choisissez le compte qui quitte le centre.'),
      ).toBeVisible();
      expect(
        screen.getByRole('link', { name: 'Retour aux utilisateurs' }),
      ).toHaveAttribute('href', '/admin/utilisateurs');
    },
  );

  test("rien ne part sans la confirmation, puis tout se fait dans l'ordre", async () => {
    allerVers('/admin/utilisateurs/depart?compte=2');
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Mener la procédure' }),
    );
    expect(screen.getByText('Facturation')).toBeVisible();
    expect(screen.getByText('WhatsApp +221770000002')).toBeVisible();
    expect(
      screen.getByText(/Désactiver Awa Essai et retirer ses accès/),
    ).toBeVisible();
    expect(appels).toEqual([]);
    expect(etats()).toEqual(['À faire', 'À faire', 'À faire', 'À faire']);

    await user.click(
      screen.getByRole('button', { name: 'Oui, mener la procédure' }),
    );
    expect(await screen.findByText('Procédure terminée.')).toBeVisible();
    expect(appels).toEqual([
      'compte 2 {"is_active":false}',
      'groupe 1 {"user_ids":[4]}',
      'canal 8',
    ]);
    expect(etats()).toEqual(['Fait', 'Fait', 'Fait', 'Fait']);
    // Ce qui a été retiré reste écrit.
    expect(screen.getByText('Facturation')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /procédure/ }),
    ).not.toBeInTheDocument();
  });

  test('une étape en échec arrête tout, et se reprend là', async () => {
    panne = true;
    allerVers('/admin/utilisateurs/depart?compte=2');
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Mener la procédure' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Oui, mener la procédure' }),
    );
    expect(await screen.findByText(/Une étape a échoué/)).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sortir de tous les groupes : Ce groupe est verrouillé.',
    );
    expect(etats()).toEqual(['Fait', 'Échec', 'À faire', 'Fait']);
    expect(appels).toEqual(['compte 2 {"is_active":false}']);

    panne = false;
    await user.click(
      screen.getByRole('button', { name: 'Reprendre la procédure' }),
    );
    expect(await screen.findByText('Procédure terminée.')).toBeVisible();
    expect(appels.slice(1)).toEqual(['groupe 1 {"user_ids":[4]}', 'canal 8']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('sans raison lisible du serveur, l’écran ne l’invente pas', async () => {
    allerVers('/admin/utilisateurs/depart?compte=2');
    const user = afficher();
    server.use(
      http.patch(`${env.API_URL}/users/:id/toggle-active/`, () =>
        HttpResponse.text('<h1>Bad Gateway</h1>', { status: 502 }),
      ),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Mener la procédure' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Oui, mener la procédure' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Désactiver le compte : le serveur n'a pas donné de raison.",
    );
  });

  test("un compte déjà désactivé n'est pas désactivé une seconde fois", async () => {
    allerVers('/admin/utilisateurs/depart?compte=3');
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Mener la procédure' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Oui, mener la procédure' }),
    );
    expect(await screen.findByText('Procédure terminée.')).toBeVisible();
    expect(appels).toEqual(['groupe 2 {"user_ids":[]}', 'canal 9']);
  });

  test("un compte hors de portée dans l'adresse n'ouvre rien", async () => {
    allerVers('/admin/utilisateurs/depart?compte=5');
    afficher('ADMIN');
    expect(
      await screen.findByText('Choisissez le compte qui quitte le centre.'),
    ).toBeVisible();
  });

  test.each(['STAFF', 'DOCTEUR'] as Role[])(
    '%s : accès refusé',
    async (role) => {
      afficher(role);
      expect(await screen.findByText(/« Gérer les comptes »/)).toBeVisible();
      expect(screen.queryByLabelText('Compte')).not.toBeInTheDocument();
    },
  );
});
