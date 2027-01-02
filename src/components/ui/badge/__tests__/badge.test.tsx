import { render, screen } from '@testing-library/react';

import { Badge } from '../badge';

describe('Badge charte v13', () => {
  test.each([
    ['default', 'bg-primary'],
    ['secondary', 'bg-secondary'],
    ['destructive', 'bg-destructive'],
    ['neutre', 'bg-surface-muted'],
    ['info', 'bg-info-subtle'],
    ['succes', 'bg-success-subtle'],
    ['alerte', 'bg-warning-subtle'],
    ['danger', 'bg-danger-subtle'],
    ['adulte', 'bg-adulte-subtle'],
    ['enfant', 'bg-enfant-subtle'],
    ['conducteur', 'bg-conducteur-subtle'],
  ] as const)('variante %s utilise le jeton %s', (variant, classe) => {
    render(<Badge variant={variant}>Libellé</Badge>);
    expect(screen.getByText('Libellé')).toHaveClass(classe);
  });

  test('coins arrondis de la charte', () => {
    render(<Badge>Mot</Badge>);
    expect(screen.getByText('Mot')).toHaveClass('rounded-md');
  });
});
