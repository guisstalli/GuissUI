import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PuceFiltre, PuceRetirable } from '../puce-filtre';

describe('puces de filtre', () => {
  test('une puce dit si son filtre est en cours', async () => {
    const onClick = vi.fn();
    render(
      <PuceFiltre actif onClick={onClick}>
        Dakar
      </PuceFiltre>,
    );
    const puce = screen.getByRole('button', { name: 'Dakar' });
    expect(puce).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(puce);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('sans état, la puce est un simple bouton', () => {
    render(<PuceFiltre>CSV</PuceFiltre>);
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-pressed');
  });

  test('la croix retire le filtre et dit lequel', async () => {
    const onRetirer = vi.fn();
    render(
      <PuceRetirable
        libelleRetrait="Retirer le filtre Dakar"
        onRetirer={onRetirer}
      >
        Dakar
      </PuceRetirable>,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retirer le filtre Dakar' }),
    );
    expect(onRetirer).toHaveBeenCalledOnce();
  });
});
