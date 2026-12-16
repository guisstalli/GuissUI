import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '../button';

describe('Button charte v13', () => {
  test('l action principale utilise le jeton primary, coins 8 px', () => {
    render(<Button>Valider</Button>);
    const bouton = screen.getByRole('button', { name: 'Valider' });
    expect(bouton).toHaveClass('bg-primary');
    expect(bouton).toHaveClass('rounded-md');
  });

  test('le bouton outline garde la bordure de champ', () => {
    render(<Button variant="outline">Annuler</Button>);
    expect(screen.getByRole('button')).toHaveClass('border-input');
  });

  test('la variante « saved » (retour Enregistré) a un contraste suffisant', () => {
    render(<Button variant="saved">Enregistré</Button>);
    const bouton = screen.getByRole('button');
    expect(bouton).toHaveClass('bg-green-700');
    expect(bouton).toHaveClass('text-white');
  });

  test('appelle onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
