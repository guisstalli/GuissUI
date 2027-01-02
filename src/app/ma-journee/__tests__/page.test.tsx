import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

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
import { aujourdhui } from '@/utils/dates-fr';

import MaJourneePage from '../page';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    headerActions,
    soleil = false,
  }: {
    children: React.ReactNode;
    title: string;
    headerActions?: React.ReactNode;
    soleil?: boolean;
  }) => (
    <>
      <h1>{title}</h1>
      {soleil && <p>Bouton plein soleil</p>}
      {headerActions}
      {children}
    </>
  ),
}));

const personne = vi.hoisted(() => ({ role: 'TECHNICIEN' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: 1, name: 'Test', role: personne.role } }),
}));

const DROITS: Record<string, string[]> = {
  TECHNICIEN: [
    'patients.read',
    'exams.read',
    'patients.write',
    'exams.technical.write',
  ],
  DATA_ENTRY: [
    'patients.read',
    'exams.read',
    'patients.write',
    'exams.technical.write',
    'exams.clinical.write',
  ],
};

const examen = (id: number, nom: string, heure: string, plus = {}) => ({
  id,
  numero_examen: `EX-${id}`,
  patient: id,
  patient_name: nom,
  site: 1,
  site_libelle: 'Site A',
  created: `${aujourdhui()}T${heure}:00`,
  modified: `${aujourdhui()}T${heure}:00`,
  ...plus,
});

const page = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

function servir({
  capabilities = DROITS.TECHNICIEN,
  vide = false,
}: { capabilities?: string[]; vide?: boolean } = {}) {
  const appels: URLSearchParams[] = [];
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
    http.get(`${env.API_URL}/depistage/sites/active/`, () =>
      HttpResponse.json(
        page([
          { id: 1, libelle: 'Site A', code: 'A' },
          { id: 2, libelle: 'Site B', code: 'B' },
        ]),
      ),
    ),
    http.get(`${env.API_URL}/depistage/examens/adultes/`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      appels.push(params);
      const termine = params.get('is_completed') === 'true';
      if (vide) return HttpResponse.json(page([]));
      if (params.get('is_driver') === 'true') {
        return HttpResponse.json(
          page(termine ? [] : [examen(3, 'Fatou SY', '11:05')]),
        );
      }
      return HttpResponse.json(
        page([
          termine
            ? examen(1, 'Omar NDIAYE', '09:30')
            : examen(2, 'Élise DIOP', '10:40'),
        ]),
      );
    }),
    http.get(`${env.API_URL}/depistage/examens/enfants/`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      appels.push(params);
      return HttpResponse.json(
        page(
          vide || params.get('is_completed') === 'true'
            ? []
            : [examen(4, 'Awa FALL', '10:00')],
        ),
      );
    }),
  );
  return appels;
}

const afficher = () => rtlRender(<MaJourneePage />, { wrapper: QueryWrapper });
const noms = () =>
  within(screen.getByRole('list', { name: 'Examens du jour' }))
    .getAllByRole('link')
    .map((lien) => lien.textContent);

beforeEach(() => {
  personne.role = 'TECHNICIEN';
  window.localStorage.clear();
});

describe.each(['TECHNICIEN', 'DATA_ENTRY'])('%s', (role) => {
  beforeEach(() => {
    personne.role = role;
  });

  test('voit les examens du jour, tous types, du plus récent au plus ancien', async () => {
    const appels = servir({ capabilities: DROITS[role] });
    afficher();

    await screen.findByRole('link', { name: /Fatou SY/ });
    expect(noms()).toEqual([
      '11:05Fatou SY ConducteurSite AEn coursReprendre',
      '10:40Élise DIOP AdulteSite AEn coursReprendre',
      // L'état d'un examen d'enfant vient du filtre, l'API ne le rend pas.
      '10:00Awa FALL EnfantSite AEn coursReprendre',
      '09:30Omar NDIAYE AdulteSite ATerminéOuvrir',
    ]);
    expect(screen.getByRole('link', { name: /Awa FALL/ })).toHaveAttribute(
      'href',
      '/exams/child/4',
    );
    expect(screen.getByRole('link', { name: /Fatou SY/ })).toHaveAttribute(
      'href',
      '/exams/adult/3',
    );
    expect(appels).toHaveLength(6);
    for (const params of appels) {
      expect(params.get('created_after')).toBe(aujourdhui());
    }
    expect(screen.getByText('Bouton plein soleil')).toBeVisible();
  });

  test('un clic sur le grand chiffre garde les examens à reprendre', async () => {
    servir({ capabilities: DROITS[role] });
    const user = userEvent.setup();
    afficher();

    const heros = await screen.findByRole('button', {
      name: /3 examens à reprendre · 4 aujourd'hui/,
    });
    await user.click(heros);
    expect(heros).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('heading', { name: 'Examens en cours' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: /Omar NDIAYE/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Awa FALL/ })).toBeVisible();
  });

  test('peut créer un patient', async () => {
    servir({ capabilities: DROITS[role] });
    afficher();
    expect(
      await screen.findByRole('button', { name: 'Nouveau patient' }),
    ).toBeVisible();
  });
});

test('le filtre compte chaque groupe, et la somme fait le total', async () => {
  servir();
  afficher();
  await screen.findByRole('link', { name: /Fatou SY/ });
  const filtre = screen.getByRole('group', {
    name: 'Filtrer les examens du jour',
  });
  expect(
    within(filtre)
      .getAllByRole('button')
      .map((bouton) => bouton.textContent),
  ).toEqual(['Tous 4', 'En cours 3', 'Terminé 1']);
});

test('le site choisi filtre la page et reste choisi au retour', async () => {
  const appels = servir();
  const user = userEvent.setup();
  const { unmount } = afficher();

  const choix = await screen.findByRole('combobox', { name: 'Site du jour' });
  await screen.findByRole('option', { name: 'Site B' });
  await user.selectOptions(choix, 'Site B');
  await waitFor(() => expect(appels.at(-1)?.get('site')).toBe('2'));
  expect(screen.getByText('Site du jour : Site B')).toBeVisible();

  unmount();
  afficher();
  expect(await screen.findByText('Site du jour : Site B')).toBeVisible();
});

test('un site fermé depuis ne laisse pas une journée vide', async () => {
  window.localStorage.setItem('guiss.site-du-jour', '99');
  const appels = servir();
  afficher();
  await waitFor(() => expect(appels.at(-1)?.get('site')).toBeNull());
  expect(screen.getByText('Site du jour : Tous les sites')).toBeVisible();
});

test('la recherche ignore les accents et dit quand rien ne correspond', async () => {
  servir();
  const user = userEvent.setup();
  afficher();
  await screen.findByRole('link', { name: /Fatou SY/ });

  const champ = screen.getByRole('searchbox', { name: 'Nom du patient' });
  await user.type(champ, 'elise');
  expect(noms()).toHaveLength(1);
  await user.clear(champ);
  await user.type(champ, 'zzz');
  expect(
    screen.getByText('Aucun examen du jour ne correspond à « zzz ».'),
  ).toBeVisible();
});

test('journée sans examen', async () => {
  servir({ vide: true });
  afficher();
  expect(
    await screen.findByText("Aucun examen ici aujourd'hui."),
  ).toBeVisible();
});

test('un échec ne se lit pas comme une journée vide', async () => {
  servir();
  server.use(
    http.get(`${env.API_URL}/depistage/examens/enfants/`, () =>
      HttpResponse.json({}, { status: 500 }),
    ),
  );
  afficher();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "Ce n'est pas une journée vide",
  );
  expect(screen.queryByText(/Aucun examen ici/)).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /indisponible/ }),
  ).toBeInTheDocument();
});

test('sans droit de lire les examens : refus nommé, rien n’est demandé', async () => {
  const appels = servir({ capabilities: ['patients.read'] });
  afficher();
  expect(await screen.findByText(/Voir les examens/)).toBeVisible();
  expect(appels).toEqual([]);
});
