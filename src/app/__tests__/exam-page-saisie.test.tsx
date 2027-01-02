import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import AdultExamPage from '@/app/exams/adult/[id]/page';
import ChildExamPage from '@/app/exams/child/[id]/page';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  creerEnveloppe,
  EXAMEN_ADULTE,
  EXAMEN_ENFANT,
  installerServeur,
} from '@/features/exams/hooks/__tests__/serveur-examen';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';
import { server } from '@/testing/mocks/server';

/** Pages d'examen réelles : la saisie passe par les vrais champs et leurs effets. */
const etat = vi.hoisted(() => ({ id: '10', push: vi.fn() }));

vi.mock('next/navigation', () => {
  const routeur = { push: etat.push, replace: vi.fn(), back: vi.fn() };
  const parametres = new URLSearchParams();
  return {
    useParams: () => ({ id: etat.id }),
    useRouter: () => routeur,
    usePathname: () => '/exams',
    useSearchParams: () => parametres,
  };
});

vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: {
      id: '7',
      role: 'DOCTEUR',
      name: 'Test',
      email: 'test@example.com',
    },
  }),
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}));

const autresAppels = () =>
  server.use(
    http.all('http://localhost:8000/*', ({ request }) =>
      HttpResponse.json(
        request.url.includes('capabilities')
          ? { is_superuser: true, capabilities: [] }
          : [],
      ),
    ),
  );

beforeEach(() => {
  // jsdom n'a pas matchMedia, lu par la barre latérale.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal('innerWidth', 1440);
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  autresAppels();
});

function afficher(type: 'adulte' | 'enfant') {
  etat.id = type === 'adulte' ? '10' : '20';
  const serveur = installerServeur(
    type === 'adulte'
      ? { type: 'adultes', examen: EXAMEN_ADULTE }
      : { type: 'enfants', examen: EXAMEN_ENFANT },
  );
  const { wrapper } = creerEnveloppe();
  render(
    <TooltipProvider>
      {type === 'adulte' ? <AdultExamPage /> : <ChildExamPage />}
    </TooltipProvider>,
    { wrapper },
  );
  return serveur;
}

/**
 * Au clavier : sans mise en page, `react-resizable-panels` croit que tout clic
 * touche sa poignée et l'annule.
 */
async function valider(element: HTMLElement) {
  act(() => element.focus());
  await userEvent.keyboard('{Enter}');
}

/** Ouvre l'étape Technique, onglet de la tension, et rend son premier champ. */
async function champTension() {
  await valider(await screen.findByRole('button', { name: /Technique/ }));
  await userEvent.click(await screen.findByRole('tab', { name: /^Tension/ }));
  return (await screen.findAllByRole('textbox'))[0];
}

const resteUneSaisie = () =>
  useGardeNavigationStore.getState().resteUneSaisie();

// Pages entières : lentes sur une machine chargée.
vi.setConfig({ testTimeout: 30_000 });

describe.each(['adulte', 'enfant'] as const)('page examen %s', (type) => {
  it("sur écran étroit, « Terminer l'examen » reste accessible par les étapes", async () => {
    vi.stubGlobal('innerWidth', 390);
    afficher(type);
    const bascule = await screen.findByRole('button', { name: /^Étape 1 sur/ });
    expect(
      screen.queryByRole('button', { name: /Conclusion/ }),
    ).not.toBeInTheDocument();

    await valider(bascule);
    await valider(screen.getByRole('button', { name: /Conclusion/ }));
    expect(
      await screen.findByRole('button', { name: "Terminer l'examen" }),
    ).toBeVisible();
  });

  it('garde le bouton « Plein soleil » dans l’en-tête, pour la campagne', async () => {
    afficher(type);
    expect(
      await screen.findByRole('button', { name: 'Plein soleil' }),
    ).toBeVisible();
  });

  it("ouvrir l'examen ne crée aucune modification", async () => {
    afficher(type);
    await champTension();
    expect(resteUneSaisie()).toBe(false);
  });

  it('taper dans un vrai champ retient le passage à « Mon profil », qui garde le brouillon', async () => {
    afficher(type);
    const champ = await champTension();
    await userEvent.clear(champ);
    await userEvent.type(champ, '18');
    expect(resteUneSaisie()).toBe(true);
    expect(window.sessionStorage).toHaveLength(1);

    // Se déconnecter passe par « Mon profil » : c'est ce lien qui prévient.
    const profil = screen.getByRole('link', { name: /^Mon profil : Test/ });
    await valider(profil);
    expect(etat.push).not.toHaveBeenCalled();
    await valider(
      await screen.findByRole('button', { name: 'Quitter sans enregistrer' }),
    );
    expect(etat.push).toHaveBeenCalledWith('/profil');
    // Le brouillon reste : « Mon profil » demandera avant de l'effacer.
    expect(window.sessionStorage).toHaveLength(1);
    // La page ne doit pas rester figée.
    await waitFor(() =>
      expect(document.body).not.toHaveStyle({ pointerEvents: 'none' }),
    );
  });
});
