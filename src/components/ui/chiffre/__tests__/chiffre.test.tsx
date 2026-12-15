import { describe, expect, test } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { Chiffre } from '../chiffre';

describe('Chiffre', () => {
  test('affiche la valeur, son unité et son libellé', () => {
    rtlRender(
      <Chiffre valeur={11} unite="sur 20" libelle="présents" sous="Thiès" />,
    );

    expect(screen.getByText('présents')).toBeVisible();
    expect(screen.getByText('sur 20')).toBeVisible();
    expect(screen.getByText('Thiès')).toBeVisible();
    expect(screen.getByText(/^11/)).toBeVisible();
  });

  test('devient un lien quand une destination est donnée', () => {
    rtlRender(<Chiffre valeur={3} libelle="à relire" href="/exams" />);

    expect(screen.getByRole('link', { name: /à relire/ })).toHaveAttribute(
      'href',
      '/exams',
    );
  });

  test("n'est pas un lien sans destination", () => {
    rtlRender(<Chiffre valeur={3} libelle="à relire" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test("l'état anormal colore le filet et la valeur", () => {
    rtlRender(<Chiffre valeur={2} libelle="alertes" ton="anormal" />);

    expect(screen.getByText('2').parentElement).toHaveClass('border-l-danger');
    expect(screen.getByText('2')).toHaveClass('text-danger');
  });

  test("une valeur absente s'affiche « — » et « indisponible », jamais 0", () => {
    rtlRender(<Chiffre valeur={undefined} libelle="Total patients" />);

    expect(screen.getByText('—')).toBeVisible();
    expect(screen.getByText('indisponible')).toBeVisible();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  test("l'état à surveiller est dit en toutes lettres, pas par la couleur seule", () => {
    rtlRender(<Chiffre valeur={4} libelle="rendez-vous" ton="surveiller" />);

    expect(screen.getByText('À surveiller')).toBeVisible();
  });
});
