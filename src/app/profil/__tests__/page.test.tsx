import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { deconnecter } from '@/lib/auth';
import { ecrireBrouillon } from '@/lib/brouillons-examen';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import ProfilPage from '../page';

const session = vi.hoisted(() => ({
  compteUrl: undefined as string | undefined,
}));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));
vi.mock('@/lib/auth', () => ({
  deconnecter: vi.fn().mockResolvedValue(undefined),
  useSession: () => ({ data: session }),
  useLogout: () => ({ logoutWithRedirect: vi.fn() }),
}));

const MOI = `${env.API_URL}/users/me/`;
const PERMISSIONS = `${env.API_URL}/users/me/permissions/`;
const PARTOUT = `${env.API_URL}/auth/jwt/logout-all/`;

/** `null` : la route ne répond pas. */
const avecPermissions = (role: string, permissions: string[] | null) =>
  server.use(
    http.get(PERMISSIONS, () =>
      permissions
        ? HttpResponse.json({
            role,
            is_superuser: role === 'SUPERUSER',
            permissions,
          })
        : HttpResponse.error(),
    ),
  );

const afficher = async (
  role: string,
  permissions: string[] | null = ['patients.read', 'patients.write'],
) => {
  avecPermissions(role, permissions);
  server.use(
    http.get(MOI, () =>
      HttpResponse.json({
        id: 7,
        email: 'awa@exemple.sn',
        role,
        is_verified: true,
        is_admin: role === 'ADMIN',
        profile: { first_name: 'Awa', last_name: 'Exemple' },
      }),
    ),
  );
  rtlRender(
    <QueryWrapper>
      <ProfilPage />
    </QueryWrapper>,
  );
  await screen.findByRole('region', { name: 'Mon compte' });
};
const carte = (name: string) => screen.getByRole('region', { name });

beforeEach(() => {
  session.compteUrl = undefined;
  window.sessionStorage.clear();
  vi.mocked(deconnecter).mockClear();
});

describe('Mon profil', () => {
  test.each([
    ['DOCTEUR', 'Médecin', 'adressez-vous à votre administrateur'],
    ['STAFF', 'Accueil', 'adressez-vous à votre administrateur'],
    ['TECHNICIEN', 'Technicien', 'adressez-vous à votre administrateur'],
    ['DATA_ENTRY', 'Agent de saisie', 'adressez-vous à votre administrateur'],
    ['ADMIN', 'Administrateur', 'adressez-vous au super-utilisateur'],
    ['SUPERUSER', 'Super-utilisateur', 'par un autre super-utilisateur'],
  ])('%s : son compte, et à qui demander un droit', async (role, nom, aide) => {
    await afficher(role);

    const compte = within(carte('Mon compte'));
    expect(compte.getByText('Awa Exemple')).toBeInTheDocument();
    expect(compte.getByText(nom)).toBeInTheDocument();
    expect(compte.getByText('awa@exemple.sn')).toBeInTheDocument();
    expect(
      within(carte('Mes droits')).getByText(new RegExp(aide)),
    ).toBeInTheDocument();
    // Ni identité, ni adresse à modifier : c'est l'administrateur qui le fait.
    expect(compte.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/vérifié/i)).not.toBeInTheDocument();
  });

  test('« Mes droits » dit ce que le serveur accorde, famille par famille', async () => {
    await afficher('DATA_ENTRY', [
      'patients.read',
      'patients.write',
      'exams.conclusion.write',
      'quality.signal',
      'notifications.personnel',
    ]);
    const droits = within(carte('Mes droits'));
    expect(
      await droits.findByText(
        'Voir les patients, créer et modifier un patient',
      ),
    ).toBeInTheDocument();
    expect(droits.getByText('Rédiger la conclusion')).toBeInTheDocument();
    expect(
      droits.getByText('Signaler une donnée à corriger'),
    ).toBeInTheDocument();
    // Ordonnances, rendez-vous… : rien n'est accordé, et c'est écrit.
    expect(droits.getAllByText('Aucun').length).toBeGreaterThan(0);
    // Un code interne ne se montre jamais.
    expect(
      droits.queryByText(/notifications\.personnel/),
    ).not.toBeInTheDocument();
  });

  test('super-utilisateur : tous les droits d’office', async () => {
    await afficher('SUPERUSER');
    expect(
      await screen.findByText("Tous les droits d'office, sans groupe"),
    ).toBeInTheDocument();
  });

  test('droits illisibles : pas de faux « Aucun », et on réessaie', async () => {
    await afficher('DOCTEUR', null);
    const droits = within(carte('Mes droits'));
    expect(await droits.findByRole('alert')).toHaveTextContent(
      "Vos droits n'ont pas pu être lus.",
    );
    expect(droits.queryByText('Aucun')).not.toBeInTheDocument();

    avecPermissions('DOCTEUR', ['exams.read']);
    await userEvent.click(droits.getByRole('button', { name: 'Réessayer' }));
    expect(await droits.findByText('Voir les examens')).toBeInTheDocument();
  });

  test('profil en panne : on peut réessayer, et se déconnecter', async () => {
    server.use(http.get(MOI, () => HttpResponse.error()));
    rtlRender(
      <QueryWrapper>
        <ProfilPage />
      </QueryWrapper>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger le profil.',
    );
    expect(
      screen.getByRole('button', { name: 'Réessayer' }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    );
    expect(deconnecter).toHaveBeenCalledTimes(1);
  });
});

describe('déconnexion', () => {
  test('cet appareil : un clic suffit quand rien n’est à perdre', async () => {
    await afficher('STAFF');
    await userEvent.click(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    );
    expect(deconnecter).toHaveBeenCalledTimes(1);
  });

  test('un examen non enregistré sur ce poste : on prévient avant', async () => {
    ecrireBrouillon(
      { type: 'adulte', examenId: 10, utilisateurId: '7' },
      { ocularTension: { od: { valeur: 18, base: 14 } } },
    );
    await afficher('DATA_ENTRY');
    await userEvent.click(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    );
    expect(deconnecter).not.toHaveBeenCalled();
    const question = within(
      screen.getByRole('group', { name: 'Confirmer la déconnexion' }),
    );
    expect(question.getByText(/examen non enregistré/)).toBeInTheDocument();

    await userEvent.click(question.getByRole('button', { name: 'Non' }));
    expect(deconnecter).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Déconnecter' }));
    expect(deconnecter).toHaveBeenCalledTimes(1);
  });

  test('tous les appareils : confirmé sur place, puis fermé par le serveur', async () => {
    let appels = 0;
    server.use(
      http.post(PARTOUT, () => {
        appels += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await afficher('DOCTEUR');
    await userEvent.click(
      screen.getByRole('button', { name: 'Déconnecter tous mes appareils' }),
    );
    expect(
      screen.getByText('Fermer toutes vos sessions ?'),
    ).toBeInTheDocument();
    expect(appels).toBe(0);

    await userEvent.click(screen.getByRole('button', { name: 'Déconnecter' }));
    await waitFor(() => expect(deconnecter).toHaveBeenCalledTimes(1));
    expect(appels).toBe(1);
  });

  test('refus du serveur : la session de cet appareil reste ouverte', async () => {
    server.use(
      http.post(PARTOUT, () => new HttpResponse(null, { status: 500 })),
    );
    await afficher('DOCTEUR');
    await userEvent.click(
      screen.getByRole('button', { name: 'Déconnecter tous mes appareils' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Déconnecter' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Déconnecter' })).toBeEnabled(),
    );
    expect(deconnecter).not.toHaveBeenCalled();
  });

  test('compte unique : ni formulaire ni fermeture, que l’API refuserait', async () => {
    session.compteUrl = 'https://compte.exemple/account';
    await afficher('ADMIN');
    expect(
      screen.queryByRole('button', { name: 'Déconnecter tous mes appareils' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    ).toBeInTheDocument();
    const motDePasse = within(carte('Changer le mot de passe'));
    expect(
      motDePasse.queryByLabelText(/mot de passe actuel/i),
    ).not.toBeInTheDocument();
    expect(motDePasse.getByRole('link')).toHaveAttribute(
      'href',
      'https://compte.exemple/account',
    );
  });
});
