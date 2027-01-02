import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CarteGraphique } from '../carte-graphique';
import { COULEUR_SERIE } from '../series';

const TABLEAU = {
  colonnes: ['Mois', 'Adultes', 'Enfants'],
  lignes: [
    ['Janvier', 12, 7],
    ['Février', null, '< 10'],
  ],
};

describe('CarteGraphique', () => {
  test('donne le titre, l’effectif, la légende et la phrase de lecture', () => {
    render(
      <CarteGraphique
        titre="Examens par mois"
        sousTitre="Tous les sites"
        effectif={{ valeur: 19, unite: 'examens' }}
        legende={[{ libelle: 'Adultes', couleur: COULEUR_SERIE.adulte }]}
        lecture="Plus d’adultes que d’enfants."
        tableau={TABLEAU}
      >
        <p>graphique</p>
      </CarteGraphique>,
    );
    const carte = screen.getByRole('region', { name: 'Examens par mois' });
    expect(carte).toHaveTextContent('Effectif 19 examens');
    expect(within(carte).getByText('graphique')).toBeVisible();
    expect(within(carte).getByRole('listitem')).toHaveTextContent('Adultes');
    expect(
      within(carte).getByText('Plus d’adultes que d’enfants.'),
    ).toBeVisible();
  });

  test('« Voir en tableau » ouvre les valeurs ; une valeur absente n’est pas un zéro', async () => {
    render(
      <CarteGraphique titre="Examens par mois" tableau={TABLEAU}>
        <p>graphique</p>
      </CarteGraphique>,
    );
    expect(screen.getByRole('table')).not.toBeVisible();
    await userEvent.click(screen.getByText('Voir en tableau'));

    expect(screen.getByRole('table')).toBeVisible();
    expect(
      screen.getByRole('row', { name: 'Janvier 12 7' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: /Février.*indisponible.*< 10/ }),
    ).toBeInTheDocument();
  });

  test('sans donnée, ni graphique ni tableau vide', () => {
    render(
      <CarteGraphique
        titre="Examens par mois"
        tableau={{ colonnes: ['Mois'], lignes: [] }}
        vide="Aucun examen sur cette période."
      >
        <p>graphique</p>
      </CarteGraphique>,
    );
    expect(screen.getByText('Aucun examen sur cette période.')).toBeVisible();
    expect(screen.queryByText('graphique')).not.toBeInTheDocument();
    expect(screen.queryByText('Voir en tableau')).not.toBeInTheDocument();
  });
});
