import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip/tooltip';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import { AppSidebar } from '../sidebar';

const etat = vi.hoisted(() => ({ role: 'DOCTEUR', chemin: '/patients/12' }));

vi.mock('next/navigation', () => ({ usePathname: () => etat.chemin }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: {
      id: '7',
      name: 'Awa Exemple',
      email: 'awa@exemple.sn',
      role: etat.role,
    },
  }),
}));

const CAPACITES = `${env.API_URL}/users/me/capabilities/`;
const avecDroits = (...capabilities: string[]) =>
  server.use(
    http.get(CAPACITES, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
  );

const afficher = () =>
  rtlRender(
    <QueryWrapper>
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      </TooltipProvider>
    </QueryWrapper>,
  );

beforeEach(() => {
  etat.role = 'DOCTEUR';
  etat.chemin = '/patients/12';
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal('innerWidth', 1440);
});

describe('AppSidebar', () => {
  test('menu plat : des liens, et un seul marqué comme la page ouverte', async () => {
    avecDroits('patients.read', 'exams.read');
    afficher();

    const menu = screen.getByRole('navigation', { name: 'Menu principal' });
    const patients = await within(menu).findByRole('link', {
      name: 'Patients',
    });
    expect(patients).toHaveAttribute('aria-current', 'page');
    expect(
      within(menu)
        .getAllByRole('link')
        .filter((lien) => lien.hasAttribute('aria-current')),
    ).toHaveLength(1);
    expect(within(menu).queryByRole('button')).not.toBeInTheDocument();
  });

  test('tant que les droits ne sont pas connus, aucune entrée ne se montre', () => {
    server.use(http.get(CAPACITES, () => new Promise(() => undefined)));
    afficher();

    expect(screen.getByText('Vérification de vos droits…')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Patients' }),
    ).not.toBeInTheDocument();
  });

  test('droits illisibles : le menu reste, le dit, et laisse réessayer', async () => {
    server.use(http.get(CAPACITES, () => HttpResponse.error()));
    afficher();

    expect(
      await screen.findByText("Vos droits n'ont pas pu être lus."),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Patients' })).toBeInTheDocument();

    avecDroits('exams.read');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('link', { name: 'Examens' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Patients' }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['DOCTEUR', 'Médecin'],
    ['STAFF', 'Accueil'],
    ['DATA_ENTRY', 'Agent de saisie'],
    ['TECHNICIEN', 'Technicien'],
    ['ADMIN', 'Administrateur'],
    ['SUPERUSER', 'Super-utilisateur'],
  ])('%s : le bas du menu ouvre « Mon profil » d’un clic', (role, libelle) => {
    etat.role = role;
    etat.chemin = '/profil';
    avecDroits();
    afficher();

    const profil = screen.getByRole('link', {
      name: `Mon profil : Awa Exemple, ${libelle}`,
    });
    expect(profil).toHaveAttribute('href', '/profil');
    expect(profil).toHaveAttribute('aria-current', 'page');
  });

  test.each([
    ['ADMIN', '/administration'],
    ['DOCTEUR', '/tableau-de-bord'],
    ['TECHNICIEN', '/ma-journee'],
  ])('%s : le logo mène à son accueil', (role, accueil) => {
    etat.role = role;
    avecDroits();
    afficher();
    expect(screen.getByRole('link', { name: /GUISS/ })).toHaveAttribute(
      'href',
      accueil,
    );
  });

  test.each([
    ['servies ici', 200, true],
    ['fermées par le serveur', 403, false],
    ['injoignables', 500, true],
  ])(
    'propositions de l’assistant %s (%s) : entrée visible %s',
    async (_, status, visible) => {
      etat.role = 'ADMIN';
      etat.chemin = '/administration';
      avecDroits('analytics.admin', 'users.manage');
      const sonde = vi.fn();
      server.use(
        http.get(`${env.API_URL}/ai-reports/insights/proposals/`, () => {
          sonde();
          return HttpResponse.json({ count: 0, results: [] }, { status });
        }),
      );
      afficher();

      const nom = "Propositions de l'assistant";
      await screen.findByRole('link', { name: 'Canaux IA' });
      await vi.waitFor(() => expect(sonde).toHaveBeenCalled());
      if (visible) {
        expect(await screen.findByRole('link', { name: nom })).toBeVisible();
      } else {
        expect(
          screen.queryByRole('link', { name: nom }),
        ).not.toBeInTheDocument();
      }
    },
  );
});
