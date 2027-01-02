import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Checkbox as CheckboxFormulaire } from '@/components/ui/form';

import { Checkbox } from '../checkbox';

describe('Checkbox', () => {
  test('une seule case pour les formulaires et le reste', () => {
    expect(CheckboxFormulaire).toBe(Checkbox);
  });

  test('18 px à l’œil, zone utile élargie de 4 px de chaque côté', () => {
    render(<Checkbox aria-label="Site inconnu" />);
    expect(screen.getByRole('checkbox')).toHaveClass(
      'size-[18px]',
      'after:-inset-1',
    );
  });

  test('se coche à la souris et au clavier', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Checkbox aria-label="Site inconnu" onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByRole('checkbox'));
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard(' ');
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });
});
