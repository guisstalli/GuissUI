import { render, screen } from '@testing-library/react';

import { Bandeau } from '../bandeau';

describe('Bandeau', () => {
  test('une alerte est annoncée sans interrompre, avec son action', () => {
    render(
      <Bandeau action={<button type="button">Relire</button>}>
        Trois valeurs à relire.
      </Bandeau>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Trois valeurs à relire.',
    );
    expect(screen.getByRole('button', { name: 'Relire' })).toBeVisible();
  });

  test('un échec interrompt le lecteur d’écran', () => {
    render(
      <Bandeau ton="anormal">Chargement des chiffres impossible.</Bandeau>,
    );
    expect(screen.getByRole('alert')).toHaveClass(
      'bg-danger-subtle',
      'text-danger',
    );
  });
});
