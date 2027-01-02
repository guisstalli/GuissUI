import { render, screen } from '@testing-library/react';
import { Search } from 'lucide-react';

import { EtatVide } from '../etat-vide';

test('dit ce qui manque et propose une suite', () => {
  render(
    <EtatVide
      icone={Search}
      action={<button type="button">Effacer la recherche</button>}
    >
      Aucun inscrit ne correspond.
    </EtatVide>,
  );
  expect(screen.getByText('Aucun inscrit ne correspond.')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Effacer la recherche' }),
  ).toBeVisible();
});
