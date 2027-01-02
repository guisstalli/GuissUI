import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConnexionCompteUnique } from '../connexion-compte-unique';

vi.mock('next/navigation', () => ({ useSearchParams: vi.fn() }));
vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  signIn: vi.fn(),
}));

const avec = (parametres: string, seule = true) => {
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(parametres) as ReturnType<typeof useSearchParams>,
  );
  // StrictMode rejoue les effets, comme en développement.
  render(<ConnexionCompteUnique seule={seule} />, { wrapper: StrictMode });
};

describe('ConnexionCompteUnique', () => {
  // Accolades voulues : Vitest appellerait la valeur renvoyée après chaque test.
  beforeEach(() => {
    vi.mocked(signIn).mockReset();
  });

  it('revient à la page demandée après la connexion', async () => {
    avec('callbackUrl=%2Fpatients', false);
    await userEvent.click(
      screen.getByRole('button', { name: /compte guiss/i }),
    );
    expect(signIn).toHaveBeenCalledWith('keycloak', {
      callbackUrl: '/patients',
    });
  });

  it('ouvre le compte unique sans clic quand il est seul, une seule fois', async () => {
    avec('callbackUrl=%2Fpatients');
    await waitFor(() => expect(signIn).toHaveBeenCalledTimes(1));
    expect(signIn).toHaveBeenCalledWith('keycloak', {
      callbackUrl: '/patients',
    });
  });

  it("sans page demandée, laisse le middleware choisir l'accueil du rôle", async () => {
    avec('');
    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith('keycloak', { callbackUrl: '/' }),
    );
  });

  it('attend un clic quand le mot de passe est aussi proposé', () => {
    avec('', false);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('explique un refus et ne repart pas tout seul', () => {
    avec('error=COMPTE_NON_HABILITE');
    expect(screen.getByRole('alert')).toHaveTextContent(/pas accès/i);
    expect(signIn).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /compte guiss/i })).toBeEnabled();
  });

  it("rend le bouton si l'ouverture automatique échoue", async () => {
    vi.mocked(signIn).mockRejectedValue(new Error('réseau coupé'));
    avec('');
    await waitFor(() => expect(signIn).toHaveBeenCalled());
    expect(
      await screen.findByRole('button', { name: /continuer/i }),
    ).toBeEnabled();
  });

  it('annonce le mot de passe seulement quand il est proposé', () => {
    avec('', false);
    expect(screen.getByText(/ou avec le mot de passe/i)).toBeInTheDocument();
  });
});
