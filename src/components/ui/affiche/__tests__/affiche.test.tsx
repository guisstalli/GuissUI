import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Affiche, heureCourte } from '../affiche';

describe('Affiche', () => {
  it('écrit la date, l’heure et le titre en français', () => {
    render(
      <Affiche
        titre="Journée des conducteurs"
        date="2027-01-16"
        heureDebut="08:00:00"
        heureFin="14:00:00"
        etiquette="Gratuit"
      />,
    );
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('janvier')).toBeInTheDocument();
    expect(screen.getByText(/Samedi, 8\sh à 14\sh/)).toBeInTheDocument();
    expect(screen.getByText('Gratuit')).toBeInTheDocument();
  });

  it('décrit la photo pour un lecteur d’écran', () => {
    render(
      <Affiche
        titre="Journée"
        date="2027-01-16"
        image={{
          url_1600: '/g.webp',
          url_640: '/p.webp',
          alt: 'Gare routière',
        }}
      />,
    );
    expect(screen.getByRole('img', { name: 'Gare routière' })).toBeVisible();
  });

  it('reste affichable tant que la date n’est pas choisie', () => {
    render(<Affiche titre="" date="" />);
    expect(screen.getByText('Date à choisir')).toBeInTheDocument();
  });

  it('raccourcit les heures', () => {
    expect(heureCourte('10:30')).toBe('10\u00a0h\u00a030');
  });
});
