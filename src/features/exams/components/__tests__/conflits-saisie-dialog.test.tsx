import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { BrouillonBandeau } from '../brouillon-bandeau';
import { ConflitsSaisieDialog } from '../conflits-saisie-dialog';

const CONFLITS = [
  { bloc: 'ocularTension', champ: 'od', mien: 18, serveur: 22 },
  { bloc: 'plaintes', champ: 'diplopie', mien: true, serveur: false },
];

test('montre les deux valeurs et exige un choix pour chaque partie', async () => {
  const onResoudre = vi.fn();
  render(<ConflitsSaisieDialog conflits={CONFLITS} onResoudre={onResoudre} />);

  expect(screen.getByText('Votre saisie : 18')).toBeInTheDocument();
  expect(screen.getByText('Version enregistrée : 22')).toBeInTheDocument();
  const appliquer = screen.getByRole('button', { name: 'Appliquer ces choix' });
  expect(appliquer).toBeDisabled();

  await userEvent.click(screen.getAllByLabelText('Garder ma saisie')[0]);
  expect(appliquer).toBeDisabled();
  await userEvent.click(
    screen.getAllByLabelText('Prendre la version enregistrée')[1],
  );
  await userEvent.click(appliquer);

  expect(onResoudre).toHaveBeenCalledWith({
    ocularTension: 'mien',
    plaintes: 'serveur',
  });
});

test('reste fermée sans conflit', () => {
  render(<ConflitsSaisieDialog conflits={[]} onResoudre={vi.fn()} />);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('le bandeau de brouillon propose de reprendre ou de supprimer', async () => {
  const onReprendre = vi.fn();
  const onSupprimer = vi.fn();
  const { rerender } = render(
    <BrouillonBandeau
      date={null}
      onReprendre={onReprendre}
      onSupprimer={onSupprimer}
    />,
  );
  expect(screen.queryByRole('status')).not.toBeInTheDocument();

  rerender(
    <BrouillonBandeau
      date={new Date(2026, 11, 23, 9, 5)}
      onReprendre={onReprendre}
      onSupprimer={onSupprimer}
    />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('23/12/2026');
  await userEvent.click(
    screen.getByRole('button', { name: 'Reprendre cette saisie' }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
  expect(onReprendre).toHaveBeenCalledTimes(1);
  expect(onSupprimer).toHaveBeenCalledTimes(1);
});
