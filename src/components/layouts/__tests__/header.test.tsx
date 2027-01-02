import { beforeEach, describe, expect, test, vi } from 'vitest';

import { SidebarProvider } from '@/components/ui/sidebar';
import { useSoleilStore } from '@/stores/soleil-store';
import { rtlRender, screen, userEvent, within } from '@/testing/test-utils';

import { Header, type AppHeaderProps } from '../header';

vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light', setTheme: vi.fn() }),
}));

function afficher(props: Partial<AppHeaderProps> = {}) {
  rtlRender(
    <SidebarProvider>
      <Header title="Patients" {...props} />
    </SidebarProvider>,
  );
}

const plein = () => screen.queryByRole('button', { name: 'Plein soleil' });

beforeEach(() => {
  useSoleilStore.getState().set(false);
});

describe('Header', () => {
  test('sans option : le titre et le thème, ni fil ni plein soleil', () => {
    afficher();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Patients' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Passer en mode sombre' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(plein()).not.toBeInTheDocument();
  });

  test('un sous-écran montre le fil d’Ariane', () => {
    afficher({
      title: 'Examens à relire',
      fil: [{ libelle: 'Tableau de bord', href: '/tableau-de-bord' }],
    });
    const fil = screen.getByRole('navigation', { name: 'Fil d’Ariane' });
    expect(
      within(fil).getByRole('link', { name: 'Tableau de bord' }),
    ).toHaveAttribute('href', '/tableau-de-bord');
  });

  test('une information se lit à droite du titre', () => {
    afficher({ info: 'Lundi 4 janvier 2027' });
    expect(screen.getByText('Lundi 4 janvier 2027')).toBeInTheDocument();
  });

  test('ordre : actions, plein soleil, notifications, thème', () => {
    afficher({
      soleil: true,
      actions: <button type="button">Nouveau patient</button>,
      notifications: <button type="button">Notifications</button>,
    });
    const noms = screen
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent);
    expect(noms.slice(-4)).toEqual([
      'Nouveau patient',
      'Plein soleil',
      'Notifications',
      'Passer en mode sombre',
    ]);
  });

  test('le tableau de bord se passe du bouton de thème', () => {
    afficher({ theme: false });
    expect(
      screen.queryByRole('button', { name: 'Passer en mode sombre' }),
    ).not.toBeInTheDocument();
  });

  test('plein soleil actif : le bouton reste partout, pour pouvoir en sortir', async () => {
    useSoleilStore.getState().set(true);
    afficher();
    await userEvent.click(screen.getByRole('button', { name: 'Plein soleil' }));
    expect(document.documentElement).not.toHaveClass('soleil');
    expect(plein()).not.toBeInTheDocument();
  });
});
