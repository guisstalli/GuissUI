import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { UniversiteLogo } from '../universite-logo';

describe("Logo de l'Université de Thiès", () => {
  test('est annoncé avec son nom et posé sur une pastille claire', () => {
    render(<UniversiteLogo size={36} className="size-9" />);

    const logo = screen.getByRole('img', { name: 'Université de Thiès' });
    expect(logo).toBeVisible();
    expect(logo).toHaveClass('bg-white', 'rounded-full');
  });
});
