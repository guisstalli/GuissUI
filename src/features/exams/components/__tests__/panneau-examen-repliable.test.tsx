import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PanneauExamenRepliable } from '../panneau-examen-repliable';

test('garde les actions repliées, puis les montre et les cache à la demande', async () => {
  render(
    <PanneauExamenRepliable>
      <button type="button">Finaliser l&apos;examen</button>
    </PanneauExamenRepliable>,
  );
  const bascule = screen.getByRole('button', { name: "Actions de l'examen" });
  const finaliser = () =>
    screen.queryByRole('button', { name: "Finaliser l'examen" });

  expect(bascule).toHaveAttribute('aria-expanded', 'false');
  expect(finaliser()).not.toBeInTheDocument();

  await userEvent.click(bascule);
  expect(bascule).toHaveAttribute('aria-expanded', 'true');
  expect(finaliser()).toBeVisible();

  await userEvent.click(bascule);
  expect(finaliser()).not.toBeInTheDocument();
});
