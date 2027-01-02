import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Segments } from '../segments';

const OUI_NON = [
  { valeur: 'oui', libelle: 'Oui' },
  { valeur: 'non', libelle: 'Non' },
] as const;

describe('Segments', () => {
  test('filtre : boutons enfoncés, avec l’effectif quand il est connu', async () => {
    const onChange = vi.fn();
    render(
      <Segments
        libelle="Filtrer par état"
        options={[
          { valeur: 'tous', libelle: 'Tous', compte: 12 },
          { valeur: 'cours', libelle: 'En cours', compte: 0 },
          { valeur: 'fini', libelle: 'Terminés' },
        ]}
        valeur="tous"
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole('group', { name: 'Filtrer par état' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Tous 12' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Terminés' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await userEvent.click(screen.getByRole('button', { name: 'En cours 0' }));
    expect(onChange).toHaveBeenCalledWith('cours');
  });

  test.each([null, undefined])(
    'réponse : rien n’est choisi d’avance (valeur %s)',
    (valeur) => {
      render(
        <Segments
          libelle="Sous cycloplégie ?"
          usage="reponse"
          options={OUI_NON}
          valeur={valeur}
          onChange={vi.fn()}
        />,
      );
      for (const bouton of screen.getAllByRole('radio')) {
        expect(bouton).not.toBeChecked();
      }
    },
  );

  test('réponse : choix à la souris', async () => {
    const onChange = vi.fn();
    render(
      <Segments
        libelle="Sous cycloplégie ?"
        usage="reponse"
        options={OUI_NON}
        valeur="oui"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Oui' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Non' }));
    expect(onChange).toHaveBeenCalledWith('non');
  });

  test('désactivé : rien ne change', async () => {
    const onChange = vi.fn();
    render(
      <Segments
        libelle="Sous cycloplégie ?"
        usage="reponse"
        options={OUI_NON}
        valeur="oui"
        onChange={onChange}
        disabled
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Non' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
