import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
  }: {
    children: React.ReactNode;
    title: string;
  }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

import ComposantsPage from '../page';

describe('/dev/composants', () => {
  test('montre les familles de composants du socle', () => {
    render(<ComposantsPage />);
    for (const titre of [
      'Palette',
      'Boutons',
      'Champs',
      'Cartes',
      'Badges',
      'Onglets',
      'Notifications',
      'Transition d’étape',
      'Retour « Enregistré »',
      'Plein soleil',
    ]) {
      expect(screen.getByRole('heading', { name: titre })).toBeInTheDocument();
    }
  });

  test('le bouton Enregistrer devient Enregistré sur place', async () => {
    render(<ComposantsPage />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Enregistrer l’examen' }),
    );
    expect(
      await screen.findByRole('button', { name: /Enregistré/ }),
    ).toBeInTheDocument();
  });

  test('le mode plein soleil se bascule', async () => {
    render(<ComposantsPage />);
    await userEvent.click(
      screen.getByRole('switch', { name: 'Mode plein soleil' }),
    );
    expect(document.documentElement).toHaveClass('soleil');
  });
});
