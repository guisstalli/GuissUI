import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { deconnecter } from '@/lib/auth';
import { rtlRender } from '@/testing/test-utils';

import NotFoundPage from '../../not-found';
import UnauthorizedPage from '../page';

const etat = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  deconnecter: vi.fn(),
  useUser: () => ({
    user: { id: '1', name: 'A', email: 'a@exemple.sn', role: etat.role },
    isLoading: false,
  }),
}));

const afficher = (role: string, droit?: string | string[]) => {
  etat.role = role;
  rtlRender(<UnauthorizedPage searchParams={{ droit }} />);
};

beforeEach(() => vi.mocked(deconnecter).mockReset());

describe('page de refus', () => {
  test('agent de saisie : le droit qui manque, à qui le demander, et son accueil', () => {
    afficher('DATA_ENTRY', 'appointments.read');
    expect(
      screen.getByRole('heading', {
        name: "Vous n'avez pas accès à cette page",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Il vous manque le droit « Voir les rendez-vous ».'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Pour un droit de plus, adressez-vous à votre administrateur.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Retour au tableau de bord' }),
    ).toHaveAttribute('href', '/tableau-de-bord');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test.each([
    ['ADMIN', "Retour à la vue d'ensemble", '/administration'],
    ['SUPERUSER', "Retour à la vue d'ensemble", '/administration'],
    ['TECHNICIEN', 'Retour au tableau de bord', '/tableau-de-bord'],
    ['STAFF', 'Retour au tableau de bord', '/tableau-de-bord'],
    ['DOCTEUR', 'Retour au tableau de bord', '/tableau-de-bord'],
  ])('%s : « %s »', (role, retour, href) => {
    afficher(role);
    expect(screen.getByRole('link', { name: retour })).toHaveAttribute(
      'href',
      href,
    );
    expect(screen.queryByText(/il vous manque/i)).not.toBeInTheDocument();
  });

  test("un texte glissé dans l'adresse n'est jamais affiché", () => {
    afficher('STAFF', 'Appelez ce numéro');
    expect(screen.queryByText(/appelez/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/il vous manque/i)).not.toBeInTheDocument();
  });

  test('compte sans rôle interne : il peut se déconnecter, et on dit un échec', async () => {
    vi.mocked(deconnecter).mockRejectedValueOnce(new Error('réseau'));
    afficher('AUTRE');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    const bouton = screen.getByRole('button', {
      name: 'Se déconnecter et changer de compte',
    });
    await userEvent.click(bouton);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Déconnexion impossible',
    );

    vi.mocked(deconnecter).mockResolvedValueOnce(undefined);
    await userEvent.click(bouton);
    await waitFor(() => expect(deconnecter).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('page introuvable', () => {
  test.each([
    ['ADMIN', '/administration'],
    ['DOCTEUR', '/tableau-de-bord'],
  ])("%s : « Retour à l'accueil » mène à %s", (role, accueil) => {
    etat.role = role;
    rtlRender(<NotFoundPage />);
    expect(
      screen.getByRole('heading', { name: "Cette page n'existe pas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: "Retour à l'accueil" }),
    ).toHaveAttribute('href', accueil);
  });
});
