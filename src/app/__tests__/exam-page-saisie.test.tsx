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
import { deconnecter } from '@/lib/auth';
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
  deconnecter: vi.fn().mockResolvedValue(undefined),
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

const resteUneSaisie = () =>
  useGardeNavigationStore.getState().resteUneSaisie();

// Pages entières : lentes sur une machine chargée.
vi.setConfig({ testTimeout: 30_000 });

describe.each(['adulte', 'enfant'] as const)('page examen %s', (type) => {
  it('sur écran étroit, « Finaliser » reste accessible et ouvre sa confirmation', async () => {
    vi.stubGlobal('innerWidth', 390);
    afficher(type);
    const bascule = await screen.findByRole('button', {
      name: "Actions de l'examen",
    });
    expect(
      screen.queryByRole('button', { name: "Finaliser l'examen" }),
    ).not.toBeInTheDocument();

    await valider(bascule);
    await valider(screen.getByRole('button', { name: "Finaliser l'examen" }));
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
  });

  it('garde le bouton « Plein soleil » dans l’en-tête, pour la campagne', async () => {
    afficher(type);
    expect(
      await screen.findByRole('button', { name: 'Plein soleil' }),
    ).toBeVisible();
  });

  it("ouvrir l'examen ne crée aucune modification", async () => {
    afficher(type);
    await waitFor(() =>
      expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(0),
    );
    expect(resteUneSaisie()).toBe(false);
  });

  it('taper dans un vrai champ retient la déconnexion, qui efface ensuite le brouillon', async () => {
    afficher(type);
    const champ = (await screen.findAllByRole('spinbutton'))[0];
    await userEvent.clear(champ);
    await userEvent.type(champ, '0.4');
    expect(resteUneSaisie()).toBe(true);
    expect(window.sessionStorage).toHaveLength(1);

    await valider(screen.getByRole('button', { name: /^Test/ }));
    await valider(
      await screen.findByRole('menuitem', { name: 'Se déconnecter' }),
    );
    expect(deconnecter).not.toHaveBeenCalled();
    await valider(
      await screen.findByRole('button', {
        name: 'Se déconnecter sans enregistrer',
      }),
    );
    expect(deconnecter).toHaveBeenCalled();
    // Menu puis fenêtre, tous deux modaux : la page ne doit pas rester figée.
    await waitFor(() =>
      expect(document.body).not.toHaveStyle({ pointerEvents: 'none' }),
    );
  });
});
