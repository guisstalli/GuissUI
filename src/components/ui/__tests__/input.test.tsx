import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { Input as InputFormulaire, InputRHF } from '@/components/ui/form';

import { Input } from '../input';

describe('Input', () => {
  test('un seul champ texte pour les formulaires et le reste', () => {
    expect(InputFormulaire).toBe(Input);
  });

  test('contour de champ, 36 px, 44 px au doigt', () => {
    render(<Input aria-label="Nom" />);
    expect(screen.getByRole('textbox')).toHaveClass(
      'border-input',
      'h-9',
      'cible',
    );
  });

  test('signale une valeur invalide par son contour', () => {
    render(<Input aria-label="Tension" aria-invalid />);
    expect(screen.getByRole('textbox')).toBeInvalid();
    expect(screen.getByRole('textbox')).toHaveClass(
      'aria-[invalid=true]:border-destructive',
    );
  });

  test('transmet sa référence, dont React Hook Form a besoin', async () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<InputRHF label="Nom" registration={{}} ref={ref} />);
    await userEvent.type(screen.getByLabelText('Nom'), 'Essai');
    expect(ref.current).toHaveValue('Essai');
  });
});
