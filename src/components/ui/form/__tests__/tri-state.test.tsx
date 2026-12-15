/**
 * Tests — TriState (oui / non / non renseigné)
 *
 * « Non renseigné » n'est pas « non » : une case à cocher les confond.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { TriState } from '../tri-state';

describe('TriState', () => {
  test('null est affiché « Non renseigné », pas « Non »', () => {
    render(<TriState aria-label="Cyclo" value={null} onChange={() => {}} />);

    expect(screen.getByRole('radio', { name: 'Non renseigné' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Non' })).not.toBeChecked();
  });

  test('false est « Non », true est « Oui »', () => {
    const { rerender } = render(
      <TriState aria-label="Cyclo" value={false} onChange={() => {}} />,
    );
    expect(screen.getByRole('radio', { name: 'Non' })).toBeChecked();

    rerender(<TriState aria-label="Cyclo" value onChange={() => {}} />);
    expect(screen.getByRole('radio', { name: 'Oui' })).toBeChecked();
  });

  test('restitue true, false ou null selon la réponse choisie', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TriState aria-label="Cyclo" value={null} onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: 'Oui' }));
    expect(onChange).toHaveBeenLastCalledWith(true);

    await user.click(screen.getByRole('radio', { name: 'Non' }));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  test('revenir à « Non renseigné » restitue null', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TriState aria-label="Cyclo" value onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: 'Non renseigné' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
