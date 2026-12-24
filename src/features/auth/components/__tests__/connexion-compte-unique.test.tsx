import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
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
  render(<ConnexionCompteUnique seule={seule} />);
};

describe('ConnexionCompteUnique', () => {
  beforeEach(() => vi.mocked(signIn).mockReset());

  it('revient à la page demandée après la connexion', async () => {
    avec('callbackUrl=%2Fpatients');
    await userEvent.click(
      screen.getByRole('button', { name: /compte guiss/i }),
    );
    expect(signIn).toHaveBeenCalledWith('keycloak', {
      callbackUrl: '/patients',
    });
  });

  it('explique un refus', () => {
    avec('error=COMPTE_NON_HABILITE');
    expect(screen.getByRole('alert')).toHaveTextContent(/pas accès/i);
  });

  it('annonce le mot de passe seulement quand il est proposé', () => {
    avec('', false);
    expect(screen.getByText(/ou avec le mot de passe/i)).toBeInTheDocument();
  });
});
