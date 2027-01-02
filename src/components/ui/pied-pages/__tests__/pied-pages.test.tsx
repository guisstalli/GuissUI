import { expect, test, vi } from 'vitest';

import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { PiedPages } from '../pied-pages';

const gestes = () => ({ onPrecedent: vi.fn(), onSuivant: vi.fn() });

test("rien s'il n'y a qu'une page", () => {
  const { container } = rtlRender(
    <PiedPages page={1} pages={1} {...gestes()} />,
  );
  expect(container).toBeEmptyDOMElement();
});

test('avance, et ne recule pas avant la première page', async () => {
  const g = gestes();
  rtlRender(<PiedPages page={1} pages={3} {...g} />);
  expect(screen.getByText('Page 1 sur 3')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Précédent' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Suivant' }));
  expect(g.onSuivant).toHaveBeenCalledOnce();
});

test('bloqué à la dernière page et pendant un chargement', () => {
  const { rerender } = rtlRender(
    <PiedPages page={3} pages={3} {...gestes()} />,
  );
  expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
  rerender(<PiedPages page={2} pages={3} enCours {...gestes()} />);
  expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Précédent' })).toBeDisabled();
});
