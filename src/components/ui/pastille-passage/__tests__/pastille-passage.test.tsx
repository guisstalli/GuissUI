import { render, screen } from '@testing-library/react';

import { PastillePassage } from '../pastille-passage';

test.each([
  ['attente', 'border-foreground'],
  ['courant', 'bg-primary'],
  ['fini', 'text-muted-foreground'],
] as const)('pastille %s', (etat, classe) => {
  render(<PastillePassage numero="A-012" etat={etat} />);
  expect(screen.getByText('A-012')).toHaveClass(classe);
});
