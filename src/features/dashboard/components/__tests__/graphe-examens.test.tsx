import { describe, expect, test } from 'vitest';

import { rtlRender, screen, within } from '@/testing/test-utils';

import { GrapheExamens } from '../graphe-examens';

const jours = [
  { date: '2026-05-05', total: 10 },
  { date: '2026-05-06', total: 14 },
  { date: '2026-05-07', total: 8 },
  { date: '2026-05-08', total: 20 },
  { date: '2026-05-09', total: 0 },
  { date: '2026-05-10', total: 11 },
  { date: '2026-05-11', total: 30 },
];

describe('Examens des 7 derniers jours', () => {
  test('écrit la valeur sur chaque barre, et le jour le plus chargé sans compter le jour en cours', () => {
    rtlRender(
      <GrapheExamens jours={jours} plancher={10} hrefExamens="/exams" />,
    );

    const graphe = screen.getByRole('img', { name: /Examens par jour/ });
    expect(graphe).toHaveTextContent('20ven. 8');
    expect(graphe).toHaveTextContent('30auj. (en cours)');
    expect(
      screen.getByText(
        '93 examens sur 7 jours, tous sites. Jour le plus chargé : vendredi 8 mai (20 examens).',
      ),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Voir les examens' }),
    ).toHaveAttribute('href', '/exams');
  });

  test('un petit nombre est masqué sur la barre et dans le tableau, un zéro reste un zéro', () => {
    rtlRender(<GrapheExamens jours={jours} plancher={10} />);

    const graphe = screen.getByRole('img', { name: /Examens par jour/ });
    expect(graphe).toHaveTextContent('< 10jeu. 7');
    expect(graphe).toHaveTextContent('0sam. 9');
    const tableau = within(screen.getByRole('table', { hidden: true }));
    expect(
      tableau.getByRole('row', { name: 'jeu. 7 < 10', hidden: true }),
    ).toBeInTheDocument();
    expect(screen.queryByText('8')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('réglage inconnu : rien n’est masqué', () => {
    rtlRender(<GrapheExamens jours={jours} />);
    expect(
      screen.getByRole('img', { name: /Examens par jour/ }),
    ).toHaveTextContent('8jeu. 7');
  });
});
