import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Chiffre } from '../chiffre';

describe('Chiffre', () => {
  test('montre la valeur, son unité, le libellé et le périmètre', () => {
    render(
      <Chiffre
        valeur={11}
        unite="sur 20"
        libelle="présents"
        sousTexte="Aujourd'hui, tous les sites"
      />,
    );
    expect(screen.getByText('11')).toBeVisible();
    expect(screen.getByText('sur 20')).toBeVisible();
    expect(screen.getByText('présents')).toBeVisible();
    expect(screen.getByText("Aujourd'hui, tous les sites")).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('zéro est un chiffre ; une valeur absente est dite indisponible', () => {
    const { rerender } = render(<Chiffre valeur={0} libelle="à relire" />);
    expect(screen.getByText('0')).toBeVisible();

    rerender(<Chiffre valeur={undefined} libelle="à relire" ton="anormal" />);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
    expect(screen.getByText('indisponible')).toBeInTheDocument();
  });

  test.each([
    ['neutre', 'text-foreground'],
    ['surveiller', 'text-warning'],
    ['anormal', 'text-danger'],
  ] as const)('le ton %s colore la valeur', (ton, classe) => {
    render(<Chiffre valeur={3} libelle="en attente" ton={ton} />);
    expect(screen.getByText('3')).toHaveClass(classe);
  });

  test('avec href, tout le bloc est un lien', () => {
    render(<Chiffre valeur={4} libelle="à relire" href="/a-relire" />);
    expect(screen.getByRole('link', { name: '4 à relire' })).toHaveAttribute(
      'href',
      '/a-relire',
    );
  });

  test('avec onClick, le bloc est un filtre enfoncé ou non', async () => {
    const onClick = vi.fn();
    render(<Chiffre valeur={4} libelle="en cours" onClick={onClick} actif />);
    const bouton = screen.getByRole('button', { name: '4 en cours' });
    expect(bouton).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(bouton);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
