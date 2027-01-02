import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { sitesHandlers } from '@/testing/mocks/handlers/sites';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import ExamensPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

interface Examen {
  id: number;
  nom: string;
  genre: 'adultes' | 'enfants';
  conducteur?: boolean;
  termine: boolean;
  jour: string;
}
let base: Examen[];
let demandes: URLSearchParams[];
let supprimes: string[];

const servir = (genre: Examen['genre']) =>
  http.get(`${env.API_URL}/depistage/examens/${genre}/`, ({ request }) => {
    const p = new URL(request.url).searchParams;
    demandes.push(p);
    const mots = p.get('search')?.toLowerCase();
    const trouves = base
      .filter(
        (e) =>
          e.genre === genre &&
          (!p.has('is_driver') ||
            String(Boolean(e.conducteur)) === p.get('is_driver')) &&
          String(e.termine) === p.get('is_completed') &&
          (!mots || e.nom.toLowerCase().includes(mots)),
      )
      .sort((a, b) => b.jour.localeCompare(a.jour));
    const debut = Number(p.get('offset') ?? 0);
    return HttpResponse.json({
      count: trouves.length,
      next: null,
      previous: null,
      results: trouves
        .slice(debut, debut + Number(p.get('limit')))
        .map((e) => ({
          id: e.id,
          numero_examen: `EX-${e.id}`,
          patient: e.id,
          patient_name: e.nom,
          site: 1,
          site_libelle: 'Thiès',
          created: e.jour,
        })),
    });
  });

beforeEach(() => {
  demandes = [];
  supprimes = [];
  base = [
    {
      id: 1,
      nom: 'Awa Adulte',
      genre: 'adultes',
      termine: false,
      jour: '2026-06-04T09:00:00Z',
    },
    {
      id: 2,
      nom: 'Omar Conducteur',
      genre: 'adultes',
      conducteur: true,
      termine: true,
      jour: '2026-06-03T09:00:00Z',
    },
    {
      id: 3,
      nom: 'Fatou Enfant',
      genre: 'enfants',
      termine: true,
      jour: '2026-06-02T09:00:00Z',
    },
  ];
  server.use(
    servir('adultes'),
    servir('enfants'),
    http.delete(
      `${env.API_URL}/depistage/examens/:genre/:id/delete/`,
      ({ params }) => {
        supprimes.push(`${params.genre}/${params.id}`);
        base = base.filter((e) => e.id !== Number(params.id));
        return new HttpResponse(null, { status: 204 });
      },
    ),
    ...sitesHandlers,
  );
});

function afficher(adresse = '/exams', role: Role = 'DOCTEUR') {
  seConnecter(role);
  allerVers(adresse);
  return rendrePage(<ExamensPage />);
}
const noms = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((ligne) => within(ligne).getAllByRole('link')[0].textContent);
const ligne = (nom: RegExp) => screen.findByRole('row', { name: nom });
const bouton = (name: RegExp) => screen.getByRole('button', { name });

describe('Examens — une seule liste', () => {
  test('mêle adultes, enfants et conducteurs, du plus récent au plus ancien', async () => {
    afficher();
    const conducteur = await ligne(/Omar Conducteur/);
    expect(noms()).toEqual([
      expect.stringContaining('Awa Adulte'),
      expect.stringContaining('Omar Conducteur'),
      expect.stringContaining('Fatou Enfant'),
    ]);
    expect(within(conducteur).getByText('Conducteur')).toBeVisible();
    expect(within(conducteur).getAllByText('Terminé')[0]).toBeVisible();
    expect(
      within(await ligne(/Fatou Enfant/)).getAllByText('Terminé')[0],
    ).toBeVisible();
    expect(screen.queryByText(/EX-/)).not.toBeInTheDocument();
  });

  test('porte sur les 4 dernières semaines', async () => {
    afficher();
    await ligne(/Awa Adulte/);
    const attendu = dayjs().subtract(28, 'day').format('YYYY-MM-DD');
    demandes.forEach((p) => expect(p.get('created_after')).toBe(attendu));
    expect(screen.getAllByText('4 dernières semaines')).toHaveLength(3);
  });

  test('les cartes comptent et filtrent par état', async () => {
    const user = afficher();
    await ligne(/Awa Adulte/);
    expect(bouton(/Tous les examens/)).toHaveTextContent('3');
    expect(bouton(/En cours/)).toHaveTextContent('1');
    expect(bouton(/Terminé/)).toHaveTextContent('2');

    await user.click(bouton(/En cours/));
    await waitFor(() => expect(noms()).toHaveLength(1));
    expect(bouton(/En cours/)).toHaveAttribute('aria-pressed', 'true');
    // Filtrer ne fausse pas les autres chiffres.
    expect(bouton(/Terminé/)).toHaveTextContent('2');
  });

  test('filtre par type, et garde le filtre dans l’adresse', async () => {
    const user = afficher('/exams?type=conducteur');
    await ligne(/Omar Conducteur/);
    expect(noms()).toHaveLength(1);
    await user.click(bouton(/^Enfants$/));
    await ligne(/Fatou Enfant/);
    await waitFor(() => expect(noms()).toHaveLength(1));
  });

  test('une recherche porte sur toutes les dates, et le dit', async () => {
    const user = afficher();
    await ligne(/Awa Adulte/);
    demandes = [];
    await user.type(
      screen.getByRole('searchbox', { name: 'Nom du patient' }),
      'fatou',
    );
    await waitFor(() => expect(noms()).toHaveLength(1));
    expect(demandes[0].get('search')).toBe('fatou');
    expect(demandes[0].has('created_after')).toBe(false);
    expect(
      screen.getAllByText('toutes dates, selon la recherche'),
    ).toHaveLength(3);
  });

  test('douze par page : la suivante continue les trois listes', async () => {
    base = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      nom: `Personne ${String(i + 1).padStart(2, '0')}`,
      genre: i % 2 ? 'adultes' : 'enfants',
      termine: i % 3 === 0,
      jour: dayjs('2026-06-30').subtract(i, 'day').toISOString(),
    }));
    const user = afficher();
    await ligne(/Personne 01/);
    expect(noms()).toHaveLength(12);
    await user.click(bouton(/Suivant/));
    await ligne(/Personne 13/);
    expect(noms().map((nom) => nom?.slice(-2))).toEqual([
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
    ]);
    expect(screen.getByText('Page 2 sur 2')).toBeVisible();
    await user.click(bouton(/Précédent/));
    expect(await ligne(/Personne 01/)).toBeVisible();
  });
});

describe('Examens — états de la page', () => {
  test('aucun examen', async () => {
    base = [];
    afficher();
    expect(await screen.findByText(/^Aucun examen dans cette/)).toBeVisible();
  });

  test('une liste en échec ne passe pas pour complète ni pour vide', async () => {
    server.use(
      http.get(
        `${env.API_URL}/depistage/examens/enfants/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    afficher();
    expect(
      await screen.findByText("Les examens n'ont pas pu être chargés."),
    ).toBeVisible();
    expect(screen.queryByText('Awa Adulte')).not.toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });
});

describe('Examens — ce que peut chaque rôle', () => {
  test.each<[Role, string, string, boolean, boolean]>([
    ['DOCTEUR', 'Reprendre', '?section=conclusion', true, true],
    ['DATA_ENTRY', 'Reprendre', '?section=conclusion', true, true],
    ['SUPERUSER', 'Reprendre', '?section=conclusion', true, true],
    ['TECHNICIEN', 'Reprendre', '', false, false],
    ['STAFF', 'Ouvrir', '', true, false],
  ])(
    '%s : « %s » un examen en cours',
    async (role, libelle, section, corrigeSite, supprime) => {
      afficher('/exams', role);
      const enCours = await ligne(/Awa Adulte/);
      expect(
        await within(enCours).findByRole('link', {
          name: `${libelle} l'examen de Awa Adulte`,
        }),
      ).toHaveAttribute('href', '/exams/adult/1');
      expect(
        within(await ligne(/Fatou Enfant/)).getByRole('link', {
          name: "Ouvrir l'examen de Fatou Enfant",
        }),
      ).toHaveAttribute('href', `/exams/child/3${section}`);
      expect(
        within(enCours).queryAllByRole('button', { name: /Modifier le site/ }),
      ).toHaveLength(corrigeSite ? 1 : 0);
      expect(
        within(enCours).queryAllByRole('button', { name: /Supprimer/ }),
      ).toHaveLength(supprime ? 1 : 0);
    },
  );

  test('supprimer dit que c’est définitif, puis la ligne part', async () => {
    const user = afficher();
    await user.click(
      within(await ligne(/Fatou Enfant/)).getByRole('button', {
        name: /Supprimer/,
      }),
    );
    expect(await screen.findByText(/irréversible/)).toBeVisible();
    await user.click(bouton(/^Supprimer définitivement$/));
    await waitFor(() => expect(supprimes).toEqual(['enfants/3']));
    await waitFor(() =>
      expect(screen.queryByText('Fatou Enfant')).not.toBeInTheDocument(),
    );
  });
});
