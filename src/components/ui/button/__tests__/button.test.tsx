import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '../button';

describe('Button Registre', () => {
  test('l action principale est un rectangle à coins 4 px (jeton primary)', () => {
    render(<Button>Valider</Button>);
    const bouton = screen.getByRole('button', { name: 'Valider' });
    expect(bouton).toHaveClass('bg-primary');
    expect(bouton).toHaveClass('rounded-md');
    expect(bouton).not.toHaveClass('shadow');
  });

  test('le bouton secondaire est une pilule à filet d encre', () => {
    render(<Button variant="outline">Annuler</Button>);
    expect(screen.getByRole('button')).toHaveClass('rounded-full');
  });

  test('appelle onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
