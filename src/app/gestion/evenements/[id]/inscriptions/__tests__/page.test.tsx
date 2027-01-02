import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { Notifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Inscription } from '@/features/events/types/inscription';
import type { EventStaff } from '@/features/events/types/schemas';
import { mockStaffEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import InscritsPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const URL_EVENEMENT = `${env.API_URL}/events/5`;
const personne = (
  id: number,
  prenom: string,
  statut: Inscription['statut'],
): Inscription => ({
  id,
  numero_inscription: `INS-2026-00${id}`,
  nom: 'Essai',
  prenom,
  phone_number: `+22177000000${id}`,
  statut,
  presente_at: statut === 'present' ? '2026-03-02T08:30:00.000Z' : null,
});

let evenement: EventStaff;
let inscriptions: Inscription[];
let pointages: unknown[];

const afficher = () =>
  rendrePage(
    <>
      <InscritsPage />
      <Notifications />
    </>,
  );
const ligne = async (nom: string) =>
  (await screen.findByText(`${nom} Essai`)).closest('tr') as HTMLElement;
const champ = () =>
  screen.findByRole('searchbox', { name: 'Chercher un inscrit' });

beforeEach(() => {
  seConnecter('STAFF');
  allerVers('/gestion/evenements/5/inscriptions', { id: '5' });
  evenement = {
    ...mockStaffEvents[0],
    id: 5,
    titre: 'Dépistage de Thiès',
    statut: 'en_cours',
    capacite_max: 60,
    places_restantes: 56,
    pour_conducteurs: false,
  };
  inscriptions = [
    personne(1, 'Awa', 'inscrit'),
    personne(2, 'Aminata', 'inscrit'),
    personne(3, 'Moussa', 'present'),
    personne(4, 'Ibou', 'absent'),
    personne(6, 'Partie', 'annule'),
  ];
  pointages = [];
  server.use(
    http.get(`${URL_EVENEMENT}/`, () => HttpResponse.json(evenement)),
    http.get(`${URL_EVENEMENT}/inscriptions/`, () =>
      HttpResponse.json({
        count: inscriptions.length,
        next: null,
        previous: null,
        results: inscriptions,
      }),
    ),
    http.get(`${URL_EVENEMENT}/statistiques/`, () =>
      HttpResponse.json({
        inscrits: 2,
        presents: 1,
        absents: 1,
        annules: 1,
        total: 5,
        taux_presence: 25,
      }),
    ),
    http.post(`${URL_EVENEMENT}/checkin/`, async ({ request }) => {
      pointages.push(await request.json());
      inscriptions = inscriptions.map((i) =>
        i.id === 1 ? personne(1, 'Awa', 'present') : i,
      );
      return HttpResponse.json({});
    }),
  );
});

describe('ce que montre l’écran', () => {
  test('quatre compteurs, et l’état de chaque inscrit', async () => {
    afficher();

    expect(await screen.findByText('sur 60 places')).toBeInTheDocument();
    for (const [valeur, libelle] of [
      ['4', 'Inscrits'],
      ['1', 'Présents'],
      ['2', 'À pointer'],
      ['1', 'Absents'],
    ]) {
      await waitFor(() =>
        expect(
          screen
            .getAllByText(libelle)
            .some((e) => e.parentElement?.textContent?.startsWith(valeur)),
        ).toBe(true),
      );
    }
    expect(screen.getByText('1 sur 4 · 2 à pointer')).toBeInTheDocument();

    const awa = await ligne('Awa');
    expect(awa).toHaveTextContent('77 000 00 01');
    expect(awa).toHaveTextContent('INS-2026-001');
    expect(await ligne('Moussa')).toHaveTextContent(/Présent\s*\d{2}:\d{2}/);
    expect(screen.queryByText('Partie Essai')).not.toBeInTheDocument();
  });

  test.each(['planifie', 'termine'] as const)(
    '%s : on lit, on ne pointe pas',
    async (statut) => {
      evenement = { ...evenement, statut };
      const user = afficher();
      await ligne('Awa');

      expect(
        screen.queryByRole('button', { name: /Présent|pointage/ }),
      ).not.toBeInTheDocument();
      await user.type(await champ(), 'awa{Enter}');
      expect(pointages).toEqual([]);
    },
  );

  test('un échec de lecture ne dit pas que personne n’est inscrit', async () => {
    server.use(
      http.get(`${URL_EVENEMENT}/inscriptions/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    afficher();
    expect(
      await screen.findByText("Les inscrits n'ont pas pu être chargés."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Personne n’est inscrit/),
    ).not.toBeInTheDocument();
  });
});

describe('pointer', () => {
  test('depuis la ligne', async () => {
    const user = afficher();
    await user.click(
      within(await ligne('Awa')).getByRole('button', {
        name: 'Présent : Awa Essai',
      }),
    );
    await waitFor(() =>
      expect(pointages).toEqual([{ numero_inscription: 'INS-2026-001' }]),
    );
    expect(await screen.findByText('Pointé : Awa Essai')).toBeInTheDocument();
    await waitFor(async () =>
      expect(await ligne('Awa')).toHaveTextContent('Présent'),
    );
  });

  test('Entrée pointe s’il ne reste qu’une personne, puis vide le champ', async () => {
    const user = afficher();
    await ligne('Awa');
    const recherche = await champ();

    await user.type(recherche, 'A');
    await user.keyboard('{Enter}');
    expect(pointages).toEqual([]);

    await user.type(recherche, 'wa');
    expect(
      await screen.findByText('Entrée : pointer Awa Essai'),
    ).toBeInTheDocument();
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(pointages).toEqual([{ numero_inscription: 'INS-2026-001' }]),
    );
    await waitFor(() => expect(recherche).toHaveValue(''));
  });

  test('une personne déjà présente ne se pointe pas par Entrée', async () => {
    const user = afficher();
    await ligne('Moussa');
    await user.type(await champ(), 'Moussa{Enter}');
    expect(screen.queryByText(/^Entrée/)).not.toBeInTheDocument();
    expect(pointages).toEqual([]);
  });

  test('un homonyme déjà présent : Entrée ne pointe pas l’autre', async () => {
    inscriptions = [
      personne(1, 'Awa', 'inscrit'),
      personne(7, 'Awa', 'present'),
    ];
    const user = afficher();
    await screen.findAllByText('Awa Essai');
    await user.type(await champ(), 'Awa{Enter}');
    expect(screen.queryByText(/^Entrée/)).not.toBeInTheDocument();
    expect(pointages).toEqual([]);

    // Le numéro lève le doute.
    await user.clear(await champ());
    await user.type(await champ(), 'INS-2026-001{Enter}');
    await waitFor(() =>
      expect(pointages).toEqual([{ numero_inscription: 'INS-2026-001' }]),
    );
  });

  test('liste incomplète : un homonyme peut manquer, Entrée attend', async () => {
    server.use(
      http.get(`${URL_EVENEMENT}/inscriptions/`, ({ request }) =>
        HttpResponse.json({
          count: 3000,
          next: null,
          previous: null,
          results:
            new URL(request.url).searchParams.get('offset') === '0'
              ? inscriptions
              : [],
        }),
      ),
    );
    const user = afficher();
    await ligne('Awa');
    await user.type(await champ(), 'awa{Enter}');
    expect(screen.queryByText(/^Entrée/)).not.toBeInTheDocument();
    expect(pointages).toEqual([]);
  });

  test('le refus du serveur s’écrit tel quel, avec le nom', async () => {
    server.use(
      http.post(`${URL_EVENEMENT}/checkin/`, () =>
        HttpResponse.json(
          { detail: 'Le numéro de permis est déjà utilisé.' },
          { status: 400 },
        ),
      ),
    );
    const user = afficher();
    await user.click(
      within(await ligne('Awa')).getByRole('button', { name: /^Présent/ }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Awa Essai : Le numéro de permis est déjà utilisé.',
    );
  });

  test('aucun résultat : on efface la recherche', async () => {
    const user = afficher();
    await ligne('Awa');
    await user.type(await champ(), 'zzz');
    expect(
      screen.getByText('Aucun inscrit ne correspond.'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Effacer la recherche' }),
    );
    expect(await ligne('Awa')).toBeInTheDocument();
  });

  test('annuler un pointage passe par la question et son motif', async () => {
    const user = afficher();
    await user.click(
      within(await ligne('Moussa')).getByRole('button', {
        name: 'Annuler le pointage de Moussa Essai',
      }),
    );
    expect(
      await screen.findByRole('alertdialog', {
        name: 'Annuler le pointage de Moussa Essai ?',
      }),
    ).toBeInTheDocument();
  });
});

describe('qui a l’écran', () => {
  test('le médecin pointe comme l’accueil', async () => {
    seConnecter('DOCTEUR');
    afficher();
    expect(
      within(await ligne('Awa')).getByRole('button', { name: /^Présent/ }),
    ).toBeInTheDocument();
  });

  test('le technicien ne l’a pas', async () => {
    seConnecter('TECHNICIEN');
    afficher();
    expect(await screen.findByText(/Gérer les événements/)).toBeInTheDocument();
    expect(screen.queryByText('Awa Essai')).not.toBeInTheDocument();
  });
});
