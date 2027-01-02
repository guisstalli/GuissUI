import { http, HttpResponse } from 'msw';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import ARelirePage from '../page';

const navigation = vi.hoisted(() => ({ replace: vi.fn(), adresse: '' }));
const personne = vi.hoisted(() => ({ role: 'DOCTEUR' }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: navigation.replace }),
  usePathname: () => '/a-relire',
  useSearchParams: () => new URLSearchParams(navigation.adresse),
}));

vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: 1, name: 'Test', role: personne.role } }),
}));

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    fil = [],
  }: {
    children: React.ReactNode;
    title: string;
    fil?: { libelle: string; href: string }[];
  }) => (
    <>
      {fil.map(({ libelle, href }) => (
        <a key={href} href={href}>
          {libelle}
        </a>
      ))}
      <h1>{title}</h1>
      {children}
    </>
  ),
}));

function servir(capabilities: string[]) {
  const appels: string[] = [];
  const noter = (nom: string, corps: object) =>
    http.get(`${env.API_URL}/analytics/${nom}/`, ({ request }) => {
      appels.push(new URL(request.url).pathname);
      return HttpResponse.json(corps);
    });
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
    noter('relecture/reunion', { total: 0, examens: [] }),
    noter('a-orienter', { count: 0, seuil_dixiemes: 3, results: [] }),
    noter('a-relire', { count: 0, next: null, previous: null, results: [] }),
    noter('overview', { a_relire: { total: 0, par_motif: {} } }),
  );
  return appels;
}

beforeEach(() => {
  navigation.replace.mockClear();
  navigation.adresse = '';
  personne.role = 'DOCTEUR';
});

test('le médecin voit les trois listes, dans l’ordre, et le chemin du retour', async () => {
  servir(['patients.read']);
  rtlRender(<ARelirePage />, { wrapper: QueryWrapper });

  expect(
    await screen.findByRole('heading', { name: 'Relectures suggérées' }),
  ).toBeVisible();
  expect(
    screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
  ).toEqual(['Relectures suggérées', 'À orienter', 'Examens à relire']);
  expect(screen.getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute(
    'href',
    '/tableau-de-bord',
  );
});

test('un motif choisi passe dans l’adresse et garde la liste de relecture', async () => {
  navigation.adresse = 'liste=ametropie_forte';
  servir(['patients.read']);
  const user = userEvent.setup();
  rtlRender(<ARelirePage />, { wrapper: QueryWrapper });

  const motifs = within(
    await screen.findByRole('group', {
      name: 'Filtrer par motif de relecture',
    }),
  );
  await user.click(motifs.getByRole('button', { name: /Drapeau rouge/ }));
  expect(navigation.replace).toHaveBeenCalledWith(
    '/a-relire?liste=ametropie_forte&motif=drapeau_rouge',
    { scroll: false },
  );
});

test.each(['STAFF', 'TECHNICIEN', 'DATA_ENTRY'])(
  '%s : accès refusé, aucune liste demandée au serveur',
  async (role) => {
    personne.role = role;
    const appels = servir(['patients.read']);
    rtlRender(<ARelirePage />, { wrapper: QueryWrapper });

    await waitFor(() =>
      expect(screen.getByText(/Voir les analytiques/)).toBeVisible(),
    );
    expect(
      screen.queryByRole('heading', { name: 'À orienter' }),
    ).not.toBeInTheDocument();
    expect(appels).toEqual([]);
  },
);
