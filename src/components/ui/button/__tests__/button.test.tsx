import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button as ButtonPartage } from '@/components/ui/button';

import { Button } from '../button';

describe('Button charte v13', () => {
  test('un seul composant Button, quelle que soit l adresse d import', () => {
    expect(Button).toBe(ButtonPartage);
  });

  test('l action principale utilise le jeton primary, coins 8 px', () => {
    render(<Button>Valider</Button>);
    const bouton = screen.getByRole('button', { name: 'Valider' });
    expect(bouton).toHaveClass('bg-primary');
    expect(bouton).toHaveClass('rounded-lg', 'h-8');
  });

  test('passe à 44 px au doigt', () => {
    render(
      <Button size="icon" aria-label="Ajouter">
        +
      </Button>,
    );
    expect(screen.getByRole('button')).toHaveClass('cible', 'cible-icone');
  });

  test('montre l attente sans perdre son libellé', () => {
    render(<Button isLoading>Envoi</Button>);
    expect(screen.getByRole('button', { name: /Envoi/ })).toBeInTheDocument();
  });

  test('asChild pose l apparence sur le lien fourni', () => {
    render(
      <Button asChild>
        <a href="/patients">Voir les patients</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Voir les patients' })).toHaveClass(
      'bg-primary',
    );
  });

  test('le bouton outline a un filet, plus clair que le contour d un champ', () => {
    render(<Button variant="outline">Annuler</Button>);
    expect(screen.getByRole('button')).toHaveClass('border-border');
  });

  test('la variante « saved » (retour Enregistré) a un contraste suffisant', () => {
    render(<Button variant="saved">Enregistré</Button>);
    const bouton = screen.getByRole('button');
    expect(bouton).toHaveClass('bg-success');
    expect(bouton).toHaveClass('text-white');
  });

  test('appelle onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
