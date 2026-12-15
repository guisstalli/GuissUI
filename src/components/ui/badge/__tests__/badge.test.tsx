import { render, screen } from '@testing-library/react';

import { Badge } from '../badge';

describe('Badge Registre', () => {
  test.each([
    ['success', 'text-success'],
    ['warning', 'text-warning'],
    ['danger', 'text-danger'],
    ['info', 'text-info'],
    ['adulte', 'text-serie-adulte'],
    ['enfant', 'text-serie-enfant-texte'],
    ['conducteur', 'text-serie-conducteur'],
  ] as const)('variante %s utilise le jeton %s', (variant, classe) => {
    render(<Badge variant={variant}>Libellé</Badge>);
    expect(screen.getByText('Libellé')).toHaveClass(classe);
  });

  test('coins presque droits', () => {
    render(<Badge>Mot</Badge>);
    expect(screen.getByText('Mot')).toHaveClass('rounded-sm');
  });
});
