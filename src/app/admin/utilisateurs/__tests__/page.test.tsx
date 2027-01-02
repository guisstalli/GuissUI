import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { adminHandlers } from '@/testing/mocks/handlers/admin';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import AdminUsersPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const compte = (
  id: number,
  role: Role,
  prenom: string,
  nom: string,
  surcharge: Record<string, unknown> = {},
) => ({
  id,
  email: `${prenom}.${nom}@exemple.test`.toLowerCase(),
  phone_number: `+2217700000${String(id).padStart(2, '0')}`,
  role,
  is_active: true,
  is_verified: true,
  is_admin: role === 'ADMIN',
  date_joined: '2026-01-15T10:00:00Z',
  user_profile: { first_name: prenom, last_name: nom, title: '', avatar: null },
  ...surcharge,
});

// La personne connectée porte le numéro 1 (profil-de-test).
const equipe = (moi: Role) => [
  compte(1, moi, 'Moi', 'Même'),
  compte(2, 'STAFF', 'Awa', 'Exemple'),
  compte(3, 'DOCTEUR', 'Béatrice', 'Essai'),
  compte(4, 'TECHNICIEN', 'Ciré', 'Modèle', { is_active: false }),
  compte(5, 'ADMIN', 'Dior', 'Autre'),
  compte(6, 'SUPERUSER', 'Élie', 'Haut'),
];

function afficher(role: Role, comptes: unknown[] = equipe(role)) {
  seConnecter(role);
  server.use(
    http.get(`${env.API_URL}/users/`, () =>
      HttpResponse.json({
        count: comptes.length,
        next: null,
        previous: null,
        results: comptes,
      }),
    ),
  );
  return rendrePage(<AdminUsersPage />);
}
const ligne = async (nom: string) => {
  const trouve = await screen.findByText(nom);
  return trouve.closest('li') as HTMLElement;
};
const tuile = (nom: RegExp) => screen.getByRole('button', { name: nom });

beforeEach(() => server.use(...adminHandlers));

describe('Utilisateurs — ce que voit chaque rôle', () => {
  test("l'accueil lit la liste, sans aucun geste", async () => {
    afficher('STAFF');
    const awa = within(await ligne('Awa Exemple'));
    expect(awa.getByText('Accueil')).toBeVisible();
    expect(awa.getByText('Actif')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Créer|Gérer|activer/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/Géré par|Votre compte/)).not.toBeInTheDocument();
  });

  test.each(['DOCTEUR', 'TECHNICIEN', 'DATA_ENTRY'] as Role[])(
    '%s : accès refusé, le droit qui manque est nommé',
    async (role) => {
      afficher(role);
      expect(
        await screen.findByText(/« Voir la liste des comptes »/),
      ).toBeVisible();
      expect(screen.queryByText('Awa Exemple')).not.toBeInTheDocument();
    },
  );

  test("l'administrateur agit sur les rangs inférieurs seulement", async () => {
    afficher('ADMIN');
    const awa = within(await ligne('Awa Exemple'));
    expect(
      awa.getByRole('link', { name: 'Droits de Awa Exemple' }),
    ).toHaveAttribute(
      'href',
      '/administration/permissions?onglet=personnes&compte=2',
    );
    expect(
      awa.getByRole('link', { name: 'Procédure de départ de Awa Exemple' }),
    ).toHaveAttribute('href', '/admin/utilisateurs/depart?compte=2');

    const moi = within(await ligne('Moi Même'));
    expect(moi.getByText('Votre compte')).toBeVisible();
    expect(moi.queryByRole('button')).not.toBeInTheDocument();
    for (const nom of ['Dior Autre', 'Élie Haut']) {
      const l = within(await ligne(nom));
      expect(l.getByText('Géré par un super-utilisateur')).toBeVisible();
      expect(l.queryByRole('button')).not.toBeInTheDocument();
      expect(l.queryByRole('link')).not.toBeInTheDocument();
    }
  });

  test('le super-utilisateur agit aussi sur un administrateur', async () => {
    afficher('SUPERUSER');
    const admin = within(await ligne('Dior Autre'));
    expect(
      admin.getByRole('button', { name: 'Désactiver le compte de Dior Autre' }),
    ).toBeVisible();
    // Deux super-utilisateurs actifs : pas « dernier ».
    expect(
      within(await ligne('Moi Même')).getByText('Votre compte'),
    ).toBeVisible();
  });

  test('dit au seul super-utilisateur actif qu’il est le dernier', async () => {
    afficher('SUPERUSER', equipe('SUPERUSER').slice(0, 5));
    expect(
      within(await ligne('Moi Même')).getByText(
        'Votre compte · dernier super-utilisateur',
      ),
    ).toBeVisible();
  });
});

describe('Utilisateurs — liste', () => {
  test('les tuiles comptent et filtrent', async () => {
    const user = afficher('ADMIN');
    await screen.findByText('Awa Exemple');
    expect(tuile(/^6 Tous les comptes/)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(tuile(/^5 Actifs/)).toBeVisible();
    await user.click(tuile(/^1 Désactivés/));
    expect(screen.getByText('Ciré Modèle')).toBeVisible();
    expect(screen.queryByText('Awa Exemple')).not.toBeInTheDocument();
  });

  test('cherche un nom ou une adresse, même en partie et sans accent', async () => {
    const user = afficher('ADMIN');
    await screen.findByText('Awa Exemple');
    const champ = screen.getByRole('searchbox', {
      name: 'Chercher un utilisateur',
    });
    await user.type(champ, 'beat');
    expect(screen.getByText('Béatrice Essai')).toBeVisible();
    expect(screen.queryByText('Awa Exemple')).not.toBeInTheDocument();
    await user.clear(champ);
    await user.type(champ, 'dior.autre@');
    expect(screen.getByText('Dior Autre')).toBeVisible();
    await user.clear(champ);
    await user.type(champ, 'zzz');
    expect(screen.getByText('Aucun utilisateur ne correspond.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Tout afficher' }));
    expect(screen.getByText('Awa Exemple')).toBeVisible();
  });

  test('filtre par rôle, avec les noms français', async () => {
    const user = afficher('ADMIN');
    await screen.findByText('Awa Exemple');
    await user.selectOptions(
      screen.getByLabelText('Filtrer par rôle'),
      'Super-utilisateur',
    );
    expect(screen.getByText('Élie Haut')).toBeVisible();
    expect(screen.queryByText('Awa Exemple')).not.toBeInTheDocument();
  });

  test('un compte supprimé reste compté, sans geste possible', async () => {
    afficher('ADMIN', [
      compte(9, 'STAFF', '', '', {
        email: 'deleted_9@deleted.invalid',
        is_active: false,
      }),
    ]);
    const l = within(await ligne('Compte supprimé'));
    expect(l.queryByRole('button')).not.toBeInTheDocument();
  });

  test("un échec n'est pas une liste vide", async () => {
    seConnecter('ADMIN');
    server.use(
      http.get(`${env.API_URL}/users/`, () =>
        HttpResponse.json({ detail: 'panne' }, { status: 500 }),
      ),
    );
    rendrePage(<AdminUsersPage />);
    expect(await screen.findByText(/n'a pas pu être chargée/)).toBeVisible();
    expect(screen.queryByText(/ne correspond/)).not.toBeInTheDocument();
  });
});

describe('Utilisateurs — activer et désactiver', () => {
  test.each([
    ['Awa Exemple', 'Désactiver', 'Non, garder', false],
    ['Ciré Modèle', 'Réactiver', 'Non', true],
  ])(
    '%s : « %s » pose la question dans la ligne',
    async (nom, geste, refus, actif) => {
      const envois: unknown[] = [];
      const user = afficher('ADMIN');
      server.use(
        http.patch(
          `${env.API_URL}/users/:id/toggle-active/`,
          async ({ request, params }) => {
            envois.push([params.id, await request.json()]);
            return HttpResponse.json({});
          },
        ),
      );
      const l = within(await ligne(nom));
      const ouvrir = () =>
        user.click(
          l.getByRole('button', { name: `${geste} le compte de ${nom}` }),
        );
      await ouvrir();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await user.click(l.getByRole('button', { name: refus }));
      expect(envois).toEqual([]);
      await ouvrir();
      await user.click(l.getByRole('button', { name: geste }));
      await waitFor(() =>
        expect(envois).toEqual([
          [nom === 'Awa Exemple' ? '2' : '4', { is_active: actif }],
        ]),
      );
    },
  );
});

describe('Créer un compte', () => {
  const ouvrir = async (role: Role) => {
    const envois: unknown[] = [];
    const user = afficher(role);
    server.use(
      http.post(`${env.API_URL}/users/admin/create/`, async ({ request }) => {
        envois.push(await request.json());
        return HttpResponse.json({ id: 99 }, { status: 201 });
      }),
    );
    await screen.findByText('Awa Exemple');
    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));
    const fenetre = within(
      await screen.findByRole('dialog', { name: 'Créer un compte' }),
    );
    return { user, fenetre, envois };
  };
  const roles = (fenetre: ReturnType<typeof within>) =>
    within(fenetre.getByLabelText(/^Rôle/))
      .getAllByRole('option')
      .map((o) => o.textContent);

  test('chaque rôle ne propose que ce que l’API lui laisse créer', async () => {
    const { fenetre } = await ouvrir('ADMIN');
    expect(roles(fenetre)).toEqual(['Choisir…', 'Accueil', 'Technicien']);
    expect(fenetre.getByText(/créés par un super-utilisateur/)).toBeVisible();
  });

  test('le super-utilisateur crée aussi un administrateur, jamais un super-utilisateur', async () => {
    const { fenetre } = await ouvrir('SUPERUSER');
    expect(roles(fenetre)).toEqual([
      'Choisir…',
      'Médecin',
      'Agent de saisie',
      'Accueil',
      'Technicien',
      'Administrateur',
    ]);
  });

  test('rien n’est choisi d’avance ; les erreurs sont en clair', async () => {
    const { user, fenetre, envois } = await ouvrir('ADMIN');
    const creer = fenetre.getByRole('button', { name: 'Créer le compte' });
    expect(fenetre.getByLabelText(/^Rôle/)).toHaveValue('');
    await user.click(creer);
    for (const message of [
      'Écrivez le prénom.',
      'Écrivez le nom.',
      "Écrivez l'adresse e-mail.",
      'Écrivez le numéro de téléphone.',
      'Choisissez le rôle.',
    ]) {
      expect(await fenetre.findByText(message)).toBeVisible();
    }
    await user.type(fenetre.getByLabelText(/^Adresse e-mail/), 'nom@exemple');
    await user.type(fenetre.getByLabelText(/^Téléphone/), '77 12');
    expect(
      await fenetre.findByText('Adresse incomplète. Exemple : nom@exemple.sn'),
    ).toBeVisible();
    expect(fenetre.getByText(/Numéro invalide : 9 chiffres/)).toBeVisible();
    expect(envois).toEqual([]);
  });

  test('dit les doublons avant l’envoi, puis envoie le compte', async () => {
    const { user, fenetre, envois } = await ouvrir('ADMIN');
    const email = fenetre.getByLabelText(/^Adresse e-mail/);
    const tel = fenetre.getByLabelText(/^Téléphone/);
    const creer = fenetre.getByRole('button', { name: 'Créer le compte' });
    await user.type(fenetre.getByLabelText(/^Prénom/), 'Fanta');
    await user.type(fenetre.getByLabelText(/^Nom/), 'Nouvelle');
    await user.type(email, 'Awa.Exemple@exemple.test');
    await user.type(tel, '77 000 00 02');
    await user.selectOptions(fenetre.getByLabelText(/^Rôle/), 'Technicien');
    await user.click(creer);
    expect(
      await fenetre.findByText('Cette adresse a déjà un compte.'),
    ).toBeVisible();
    await user.clear(email);
    await user.type(email, 'fanta@exemple.test');
    await user.click(creer);
    expect(
      await fenetre.findByText(
        'Ce numéro est déjà utilisé par un autre compte.',
      ),
    ).toBeVisible();
    await user.clear(tel);
    await user.type(tel, '77 123 45 67');
    await user.click(creer);
    await waitFor(() =>
      expect(envois).toEqual([
        {
          title: '',
          first_name: 'Fanta',
          last_name: 'Nouvelle',
          email: 'fanta@exemple.test',
          phone_number: '+221771234567',
          role: 'TECHNICIEN',
        },
      ]),
    );
  });
});
