import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { Notifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import AdministrationPermissionsPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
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

const compte = (
  id: number,
  role: Role,
  prenom: string,
  surcharge: Record<string, unknown> = {},
) => ({
  id,
  email: `${prenom}@exemple.test`.toLowerCase(),
  role,
  is_active: true,
  user_profile: { first_name: prenom, last_name: 'Essai' },
  ...surcharge,
});
// La personne connectée porte le numéro 1 (profil-de-test).
const equipe = (moi: Role) => [
  compte(1, moi, 'Moi'),
  compte(2, 'STAFF', 'Awa'),
  compte(3, 'DOCTEUR', 'Binta'),
  compte(4, 'TECHNICIEN', 'Cheikh', { is_active: false }),
  compte(5, 'ADMIN', 'Dior'),
  compte(6, 'SUPERUSER', 'Elhadj'),
  compte(7, 'STAFF', 'Parti', { email: 'deleted-7@deleted.invalid' }),
];

type Groupe = {
  id: number;
  name: string;
  description: string;
  is_system: boolean;
  capabilities: string[];
  user_ids: number[];
  created_at: string;
};
const groupe = (
  id: number,
  name: string,
  capabilities: string[],
  user_ids: number[],
  surcharge: Partial<Groupe> = {},
): Groupe => ({
  id,
  name,
  description: 'Texte ancien',
  is_system: false,
  capabilities,
  user_ids,
  created_at: '2026-01-15T10:00:00Z',
  ...surcharge,
});
const droit = (
  code: string,
  category: string,
  label = 'Libellé du serveur',
) => ({
  code,
  label,
  category,
  description: 'Une explication',
});

let groupes: Groupe[];
let corps: { url: string; body: unknown }[];
/** Réponse forcée d'un PUT, par fin d'adresse. */
let refus: Record<string, { status: number; detail: string }>;

beforeEach(() => {
  allerVers('/administration/permissions');
  corps = [];
  refus = {};
  groupes = [
    groupe(1, 'Facturation', ['billing.view'], [2, 4]),
    groupe(2, 'Dictée', [], []),
    groupe(3, 'Encadrement', ['logs.reads.view'], [5]),
  ];
});

function afficher(role: Role = 'ADMIN') {
  seConnecter(role);
  const noter = async (request: Request) => {
    const body = (await request.json()) as Record<string, never>;
    corps.push({ url: new URL(request.url).pathname, body });
    return body;
  };
  const remplacer =
    (champ: 'user_ids' | 'capabilities', cle: string) =>
    async ({
      request,
      params,
    }: {
      request: Request;
      params: Record<string, unknown>;
    }) => {
      const body = await noter(request);
      const non = refus[cle];
      if (non) {
        return HttpResponse.json(
          { message: non.detail },
          { status: non.status },
        );
      }
      const cible = groupes.find(({ id }) => id === Number(params.id))!;
      cible[champ] = body[cle];
      return HttpResponse.json(cible);
    };
  const url = `${env.API_URL}/users/permission-groups/`;
  const comptes = equipe(role);
  server.use(
    http.get(`${env.API_URL}/users/`, () =>
      HttpResponse.json({
        count: comptes.length,
        next: null,
        previous: null,
        results: comptes,
      }),
    ),
    http.get(`${env.API_URL}/users/capabilities/`, () =>
      HttpResponse.json([
        droit('billing.manage', 'facturation'),
        droit('billing.view', 'facturation'),
        droit('patients.read', 'dossiers'),
        droit('logs.reads.view', 'administration'),
        droit('dictee.utiliser', 'ia', 'Dicter dans les champs libres'),
      ]),
    ),
    http.get(url, () => HttpResponse.json(groupes)),
    http.post(url, async ({ request }) => {
      const { name } = await noter(request);
      const cree = groupe(9, name, [], []);
      groupes.push(cree);
      return HttpResponse.json(cree, { status: 201 });
    }),
    http.put(`${url}:id/users/`, remplacer('user_ids', 'user_ids')),
    http.put(
      `${url}:id/capabilities/`,
      remplacer('capabilities', 'capability_codes'),
    ),
    http.delete(`${url}:id/`, ({ params }) => {
      corps.push({ url: `DELETE ${params.id}`, body: null });
      groupes = groupes.filter(({ id }) => id !== Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return rendrePage(
    <>
      <Notifications />
      <AdministrationPermissionsPage />
    </>,
  );
}

const region = (name: string) => screen.findByRole('region', { name });
const bouton = (name: string | RegExp) => screen.getByRole('button', { name });

describe('Droits — groupes', () => {
  test('les groupes à gauche, le premier ouvert à droite', async () => {
    afficher();
    const liste = within(await region('Groupes'));
    expect(screen.getByRole('heading', { name: 'Droits' })).toBeVisible();
    expect(
      liste.getByRole('button', { name: /Facturation 2 membres · 1 droit/ }),
    ).toHaveAttribute('aria-current', 'true');
    expect(liste.getByText(/Il n'en retire jamais/)).toBeVisible();
    expect(screen.queryByText('Texte ancien')).not.toBeInTheDocument();
    const detail = within(await region('Facturation'));
    expect(
      detail.getByRole('button', { name: 'Facturation 1 sur 2' }),
    ).toBeVisible();
    expect(
      detail.getByRole('button', { name: 'Dossiers patients Rien' }),
    ).toBeVisible();
    expect(screen.getByText('Aucun changement en cours')).toBeVisible();
    expect(bouton('Vérifier et enregistrer')).toBeDisabled();
  });

  test("ce que l'API ne sait pas faire n'est pas montré", async () => {
    afficher('SUPERUSER');
    await region('Groupes');
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Groupes',
      'Personnes',
    ]);
    expect(
      screen.queryByText(/Simulateur|Historique|À valider|Motif|Code à 6/),
    ).not.toBeInTheDocument();
  });

  test('un droit coché attend la vérification, puis part avec la liste entière', async () => {
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: /^Facturation 1 sur 2/ }),
    );
    await user.click(
      screen.getByRole('checkbox', { name: /Créer et encaisser les factures/ }),
    );
    expect(screen.getByText('Ajouté')).toBeVisible();
    expect(bouton('Facturation 1 changé Tout')).toBeVisible();
    expect(screen.getByText('1 changement à vérifier')).toBeVisible();
    expect(corps).toEqual([]);

    await user.click(bouton('Vérifier et enregistrer'));
    const fenetre = within(
      await screen.findByRole('dialog', {
        name: "Vérifier avant d'enregistrer",
      }),
    );
    expect(
      fenetre.getByText(/Créer et encaisser les factures · groupe Facturation/),
    ).toBeVisible();
    const concernees = fenetre.getByRole('list', {
      name: 'Personnes concernées',
    });
    expect(concernees).toHaveTextContent(
      'Awa Essai reçoit : Créer et encaisser les factures',
    );
    expect(fenetre.getByText(/un droit du rôle reste acquis/)).toBeVisible();

    await user.click(fenetre.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Changements enregistrés')).toBeVisible();
    expect(corps).toEqual([
      {
        url: expect.stringMatching(/permission-groups\/1\/capabilities\/$/),
        body: { capability_codes: ['billing.view', 'billing.manage'] },
      },
    ]);
    expect(screen.getByText('Aucun changement en cours')).toBeVisible();
  });

  test('annuler vide le brouillon sans rien envoyer', async () => {
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: /^Facturation 1 sur 2/ }),
    );
    await user.click(screen.getByRole('checkbox', { name: /billing.view/ }));
    expect(screen.getByText('Retiré')).toBeVisible();
    await user.click(bouton('Annuler les changements'));
    expect(
      screen.getByRole('checkbox', { name: /billing.view/ }),
    ).toBeChecked();
    expect(screen.getByText('Aucun changement en cours')).toBeVisible();
    expect(corps).toEqual([]);
  });

  test("les groupes sont relus : le changement d'un autre n'est pas effacé", async () => {
    const user = afficher();
    await user.click(await screen.findByRole('button', { name: 'Membres' }));
    await user.selectOptions(screen.getByLabelText('Ajouter un membre'), [
      screen.getByRole('option', { name: 'Binta Essai · Médecin' }),
    ]);
    groupes[0].user_ids = [2];
    await user.click(bouton('Vérifier et enregistrer'));
    await user.click(
      await screen.findByRole('button', { name: 'Enregistrer' }),
    );
    await waitFor(() => expect(corps).toHaveLength(1));
    expect(corps[0]).toEqual({
      url: expect.stringMatching(/permission-groups\/1\/users\/$/),
      body: { user_ids: [2, 3] },
    });
  });

  test('les membres se retirent en ligne ; les candidats sont les rangs inférieurs actifs', async () => {
    const user = afficher();
    await user.click(await screen.findByRole('button', { name: 'Membres' }));
    const detail = within(await region('Facturation'));
    expect(detail.getByText('Désactivé')).toBeVisible();
    expect(
      detail.getAllByRole('option').map(({ textContent }) => textContent),
    ).toEqual(['Choisir…', 'Binta Essai · Médecin']);
    await user.click(
      detail.getByRole('button', { name: 'Retirer Awa Essai du groupe' }),
    );
    expect(detail.getByText('Retiré')).toBeVisible();
    await user.click(
      detail.getByRole('button', { name: 'Garder Awa Essai dans le groupe' }),
    );
    expect(detail.getByText('Aucun changement en cours')).toBeVisible();
  });

  test("un groupe d'un compte de même rang se lit seulement", async () => {
    const user = afficher('ADMIN');
    await user.click(
      await screen.findByRole('button', { name: /Encadrement/ }),
    );
    const detail = within(await region('Encadrement'));
    expect(detail.getByText(/lecture seule ici/)).toBeVisible();
    expect(
      detail.queryByRole('button', { name: 'Supprimer le groupe' }),
    ).not.toBeInTheDocument();
    await user.click(detail.getByRole('button', { name: /Administration/ }));
    expect(detail.getByRole('checkbox')).toBeDisabled();
    await user.click(detail.getByRole('button', { name: 'Membres' }));
    expect(
      detail.queryByRole('button', { name: /^Retirer/ }),
    ).not.toBeInTheDocument();
  });

  test('le super-utilisateur modifie ce même groupe', async () => {
    const user = afficher('SUPERUSER');
    await user.click(
      await screen.findByRole('button', { name: /Encadrement/ }),
    );
    const detail = within(await region('Encadrement'));
    await user.click(detail.getByRole('button', { name: 'Membres' }));
    expect(
      detail.getByRole('button', { name: 'Retirer Dior Essai du groupe' }),
    ).toBeVisible();
  });

  test('créer un groupe : un nom seul, libre et non réservé', async () => {
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Créer un groupe' }),
    );
    await user.click(bouton('Créer'));
    expect(screen.getByText('Écrivez le nom du groupe.')).toBeVisible();
    const champ = screen.getByLabelText(/Nom du groupe/);
    await user.type(champ, 'dictee');
    expect(screen.getByText('Un groupe porte déjà ce nom.')).toBeVisible();
    await user.clear(champ);
    await user.type(champ, 'Rôle : Garde');
    expect(screen.getByText(/est réservé aux groupes des rôles/)).toBeVisible();
    await user.clear(champ);
    await user.type(champ, 'Garde de nuit ');
    await user.click(bouton('Créer'));
    expect(await screen.findByText('Groupe créé, sans droit')).toBeVisible();
    expect(corps[0].body).toEqual({ name: 'Garde de nuit' });
    expect(await region('Garde de nuit')).toBeVisible();
  });

  test('supprimer dit combien de membres perdent les droits', async () => {
    const user = afficher();
    await user.click(
      await screen.findByRole('button', { name: 'Supprimer le groupe' }),
    );
    expect(
      screen.getByText(/2 membres perdront les droits donnés par ce groupe/),
    ).toBeVisible();
    await user.click(bouton('Non'));
    await user.click(bouton(/^Dictée/));
    await user.click(bouton('Supprimer le groupe'));
    expect(screen.getByText('Supprimer ce groupe vide ?')).toBeVisible();
    await user.click(bouton('Supprimer'));
    expect(await screen.findByText('Groupe supprimé')).toBeVisible();
    expect(corps).toEqual([{ url: 'DELETE 2', body: null }]);
  });

  test('un groupe du système ne se supprime pas', async () => {
    groupes = [groupe(1, 'Interne', [], [], { is_system: true })];
    afficher('SUPERUSER');
    await region('Interne');
    expect(screen.getByText('Groupes du système')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Supprimer le groupe' }),
    ).not.toBeInTheDocument();
  });

  test('aucun groupe : la liste le dit et propose la création', async () => {
    groupes = [];
    afficher();
    expect(await screen.findByText('Aucun groupe.')).toBeVisible();
    expect(bouton('Créer un groupe')).toBeVisible();
  });
});

describe("Droits — refus et pannes à l'enregistrement", () => {
  const MESSAGE =
    'Un compte administrateur ne peut recevoir aucun droit sur les patients (patients.read).';

  async function enregistrerUnMembreEtUnDroit() {
    const user = afficher('SUPERUSER');
    await user.click(
      await screen.findByRole('button', { name: /^Dossiers patients/ }),
    );
    await user.click(screen.getByRole('checkbox', { name: /patients.read/ }));
    await user.click(bouton('Membres'));
    await user.selectOptions(screen.getByLabelText('Ajouter un membre'), '5');
    await user.click(bouton('Vérifier et enregistrer'));
    await user.click(
      await screen.findByRole('button', { name: 'Enregistrer' }),
    );
    return user;
  }

  test('le refus de la politique est expliqué sans code, et le reste est gardé', async () => {
    refus = { capability_codes: { status: 400, detail: MESSAGE } };
    const user = await enregistrerUnMembreEtUnDroit();
    const fenetre = await screen.findByRole('alertdialog', {
      name: "Refusé par la politique d'attribution",
    });
    expect(fenetre).toHaveTextContent(
      '1 changement est enregistré, pas le reste.',
    );
    expect(fenetre).toHaveTextContent('(Voir les patients)');
    expect(fenetre).not.toHaveTextContent('patients.read');
    await user.click(within(fenetre).getByRole('button', { name: 'Compris' }));
    expect(screen.getByText('1 changement à vérifier')).toBeVisible();
  });

  test('une panne se dit dans la fenêtre, sans perdre le brouillon', async () => {
    refus = { user_ids: { status: 500, detail: 'Panne' } };
    await enregistrerUnMembreEtUnDroit();
    const alerte = await screen.findByRole('alert');
    expect(alerte).toHaveTextContent("Rien n'est enregistré.");
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(corps).toHaveLength(1);
  });
});

describe('Droits — une personne', () => {
  test("ses groupes, ce qu'ils donnent, et les liens de l'en-tête", async () => {
    allerVers('/administration/permissions?onglet=personnes&compte=2');
    const user = afficher();
    const fiche = within(await region('Awa Essai'));
    expect(fiche.getByText(/Voir la facturation/)).toHaveTextContent(
      'Voir la facturation · par le groupe Facturation',
    );
    expect(fiche.getByText(/ils ne sont pas listés ici/)).toHaveTextContent(
      'Les droits du rôle Accueil',
    );
    expect(
      fiche.getByRole('link', { name: 'Procédure de départ' }),
    ).toHaveAttribute('href', '/admin/utilisateurs/depart?compte=2');
    // Le groupe d'un administrateur ne lui est pas proposé.
    expect(
      fiche.getAllByRole('option').map(({ textContent }) => textContent),
    ).toEqual(['Choisir…', 'Dictée']);

    await user.selectOptions(fiche.getByLabelText('Ajouter à un groupe'), '2');
    await user.click(
      fiche.getByRole('button', { name: 'Retirer Facturation' }),
    );
    expect(fiche.getByText('2 changements à vérifier')).toBeVisible();
    await user.click(
      fiche.getByRole('button', { name: 'Vérifier et enregistrer' }),
    );
    expect(
      await screen.findByText(/ne reçoit plus : Voir la facturation/),
    ).toBeVisible();
    await user.click(bouton('Enregistrer'));
    await screen.findByText('Changements enregistrés');
    expect(corps.map(({ body }) => body)).toEqual([
      { user_ids: [2] },
      { user_ids: [4] },
    ]);
  });

  test.each([
    ['ADMIN', 1, 'Moi Essai', /Votre compte : lecture seule/],
    ['ADMIN', 5, 'Dior Essai', /de votre rang ou plus haut/],
    ['ADMIN', 4, 'Cheikh Essai', /Compte désactivé/],
    ['SUPERUSER', 6, 'Elhadj Essai', /tous les droits d'office, sans groupe/],
  ] as [Role, number, string, RegExp][])(
    '%s lit seulement le compte %i',
    async (role, id, nom, raison) => {
      allerVers(`/administration/permissions?onglet=personnes&compte=${id}`);
      afficher(role);
      const fiche = within(await region(nom));
      expect(fiche.getByText(raison)).toBeVisible();
      expect(fiche.queryByRole('button')).not.toBeInTheDocument();
      expect(fiche.queryByRole('combobox')).not.toBeInTheDocument();
    },
  );

  test("un compte supprimé n'est pas dans la liste", async () => {
    allerVers('/administration/permissions?onglet=personnes');
    afficher();
    const liste = within(await region('Personnes'));
    expect(liste.getAllByRole('button')).toHaveLength(6);
  });
});

describe('Droits — accès', () => {
  test("sans le droit de gérer les droits, l'écran ne s'ouvre pas", async () => {
    afficher('STAFF');
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Groupes')).not.toBeInTheDocument();
  });

  test('un échec de chargement se dit, et se réessaie', async () => {
    const user = afficher();
    server.use(
      http.get(
        `${env.API_URL}/users/permission-groups/`,
        () => new HttpResponse(null, { status: 500 }),
        { once: true },
      ),
    );
    expect(
      await screen.findByText("Les droits n'ont pas pu être chargés."),
    ).toBeVisible();
    await user.click(bouton('Réessayer'));
    expect(await region('Facturation')).toBeVisible();
  });
});
