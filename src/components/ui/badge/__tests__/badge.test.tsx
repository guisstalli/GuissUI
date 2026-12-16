import { render, screen } from '@testing-library/react';

import { Badge } from '../badge';

describe('Badge charte v13', () => {
  test.each([
    ['default', 'bg-primary'],
    ['secondary', 'bg-secondary'],
    ['destructive', 'bg-destructive'],
  ] as const)('variante %s utilise le jeton %s', (variant, classe) => {
    render(<Badge variant={variant}>Libellé</Badge>);
    expect(screen.getByText('Libellé')).toHaveClass(classe);
  });

  test('coins arrondis de la charte', () => {
    render(<Badge>Mot</Badge>);
    expect(screen.getByText('Mot')).toHaveClass('rounded-md');
  });
});
