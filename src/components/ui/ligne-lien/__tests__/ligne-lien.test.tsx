import { render, screen } from '@testing-library/react';

import { LigneLien, ListeLignes } from '../ligne-lien';

describe('LigneLien', () => {
  test('chaque ligne est un seul lien dans une liste', () => {
    render(
      <ListeLignes aria-label="Examens à relire">
        <li>
          <LigneLien href="/exams/adult/1">A. D.</LigneLien>
        </li>
        <li>
          <LigneLien href="/exams/adult/2" aria-label="Reprendre l'examen B">
            B. F.
          </LigneLien>
        </li>
      </ListeLignes>,
    );
    expect(
      screen.getByRole('list', { name: 'Examens à relire' }),
    ).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'A. D.' })).toHaveAttribute(
      'href',
      '/exams/adult/1',
    );
    expect(
      screen.getByRole('link', { name: "Reprendre l'examen B" }),
    ).toHaveTextContent('B. F.');
  });
});
