import { describe, expect, test, vi } from 'vitest';

import { render, screen } from '@/testing/test-utils';

import { EtatFerme, estFerme } from '../etat-ferme';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));

describe('EtatFerme', () => {
  test('dit que l’écran n’est pas ouvert et ramène à l’accueil', () => {
    render(<EtatFerme />);

    expect(screen.getByRole('status')).toHaveTextContent(
      "Cet écran n'est pas ouvert ici",
    );
    expect(screen.getByRole('link')).toHaveAttribute('href');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('seul un refus du serveur vaut fermeture', () => {
    expect(estFerme({ status: 403 })).toBe(true);
    expect(estFerme({ status: 500 })).toBe(false);
    expect(estFerme(null)).toBe(false);
  });
});
