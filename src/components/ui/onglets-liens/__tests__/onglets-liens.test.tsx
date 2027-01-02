import { render, screen } from '@testing-library/react';

import { OngletsLiens } from '../onglets-liens';

test('marque la page en cours et les étapes faites', () => {
  render(
    <OngletsLiens
      libelle="Mesures techniques"
      liens={[
        { href: '/acuite', libelle: 'Acuité visuelle', fait: true },
        { href: '/refraction', libelle: 'Réfraction', actif: true },
      ]}
    />,
  );
  expect(
    screen.getByRole('navigation', { name: 'Mesures techniques' }),
  ).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Acuité visuelle fait' }),
  ).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('link', { name: 'Réfraction' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
