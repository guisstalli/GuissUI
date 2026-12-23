import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';

import { useGardeNavigation } from '../use-garde-navigation';

const routeur = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => routeur }));

function Page({ modifie }: { modifie: () => boolean }) {
  useGardeNavigation(modifie);
  return (
    <>
      <a href="/patients/2">Retour au patient</a>
      <a href="/patients/3" target="_blank" rel="noreferrer">
        Nouvel onglet
      </a>
      <GardeNavigationDialog />
    </>
  );
}

const fermerOnglet = () => {
  const evenement = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(evenement);
  return evenement.defaultPrevented;
};

// jsdom ne navigue pas : on neutralise le clic qui aurait atteint le navigateur.
const clicsArrives = vi.fn((e: Event) => e.preventDefault());

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/exams/adult/10');
  window.addEventListener('click', clicsArrives);
});
afterEach(() => window.removeEventListener('click', clicsArrives));

describe('garde de sortie', () => {
  it('ne retient rien quand tout est enregistré', async () => {
    render(<Page modifie={() => false} />);
    expect(fermerOnglet()).toBe(false);
    await userEvent.click(screen.getByText('Retour au patient'));
    expect(clicsArrives).toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('prévient à la fermeture de l’onglet', () => {
    const { unmount } = render(<Page modifie={() => true} />);
    expect(fermerOnglet()).toBe(true);
    unmount();
    expect(fermerOnglet()).toBe(false);
  });

  it('retient un lien interne : rester, puis quitter', async () => {
    render(<Page modifie={() => true} />);
    await userEvent.click(screen.getByText('Retour au patient'));
    expect(clicsArrives).not.toHaveBeenCalled();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Rester sur la page' }),
    );
    expect(routeur.push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText('Retour au patient'));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Quitter sans enregistrer' }),
    );
    expect(routeur.push).toHaveBeenCalledWith('/patients/2');
    // Sortie acceptée : le navigateur ne repose pas la question.
    expect(fermerOnglet()).toBe(false);
  });

  it('laisse passer un lien qui ouvre un autre onglet', async () => {
    render(<Page modifie={() => true} />);
    await userEvent.click(screen.getByText('Nouvel onglet'));
    expect(clicsArrives).toHaveBeenCalled();
  });

  it('retient le bouton Précédent, sans que le routeur le voie', async () => {
    window.history.replaceState(null, '', '/patients/2');
    window.history.pushState(null, '', '/exams/adult/10');
    const routeurInterne = vi.fn();
    window.addEventListener('popstate', routeurInterne);
    render(<Page modifie={() => true} />);

    act(() => window.history.back());
    const quitter = await screen.findByRole('button', {
      name: 'Quitter sans enregistrer',
    });
    await waitFor(() =>
      expect(window.location.pathname).toBe('/exams/adult/10'),
    );
    expect(routeurInterne).not.toHaveBeenCalled();

    await userEvent.click(quitter);
    await waitFor(() => expect(window.location.pathname).toBe('/patients/2'));
    expect(routeurInterne).toHaveBeenCalledTimes(1);
    window.removeEventListener('popstate', routeurInterne);
  });
});
