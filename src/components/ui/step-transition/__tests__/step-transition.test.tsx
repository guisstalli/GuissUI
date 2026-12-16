import { render, screen, waitFor } from '@testing-library/react';

import { StepTransition } from '../step-transition';

// `useReducedMotion` de motion lit la préférence UNE fois au chargement du
// module : on le pilote directement pour tester les deux cas.
const reducedMotion = vi.hoisted(() => ({ valeur: false }));

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => reducedMotion.valeur,
}));

function mockReducedMotion(reduit: boolean) {
  reducedMotion.valeur = reduit;
}

describe('StepTransition', () => {
  test('affiche le contenu de l etape courante', () => {
    mockReducedMotion(false);
    render(
      <StepTransition stepKey="acuite">
        <p>Étape acuité</p>
      </StepTransition>,
    );
    expect(screen.getByText('Étape acuité')).toBeInTheDocument();
  });

  test('remplace l etape quand la clé change', async () => {
    mockReducedMotion(false);
    const { rerender } = render(
      <StepTransition stepKey="a">
        <p>Étape A</p>
      </StepTransition>,
    );
    rerender(
      <StepTransition stepKey="b">
        <p>Étape B</p>
      </StepTransition>,
    );
    expect(await screen.findByText('Étape B')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText('Étape A')).not.toBeInTheDocument(),
    );
  });

  test('sans mouvement quand prefers-reduced-motion est actif', () => {
    mockReducedMotion(true);
    render(
      <StepTransition stepKey="a" data-testid="etape">
        <p>Étape A</p>
      </StepTransition>,
    );
    const zone = screen.getByTestId('etape');
    expect(zone).toHaveAttribute('data-reduced-motion', 'true');
    expect(zone.getAttribute('style') ?? '').not.toMatch(/translate/);
  });
});
