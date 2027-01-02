import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import EvenementsPage from '@/app/gestion/evenements/page';
import { env } from '@/config/env';
import type { EventStaff } from '@/features/events/types/schemas';
import { mockStaffEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';
import { aujourdhui } from '@/utils/dates-fr';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const ev = (id: number, partiel: Partial<EventStaff>): EventStaff => ({
  ...mockStaffEvents[0],
  id,
  slug: `ev-${id}`,
  date_event: '2090-01-10',
  pour_conducteurs: false,
  type_examen: 'adulte',
  capacite_max: 50,
  places_restantes: 38,
  ...partiel,
});

const EVENEMENTS = [
  ev(1, { titre: 'Thiès', lieu: 'Mairie de Thiès' }),
  ev(2, {
    titre: 'Mbour',
    date_event: '2090-02-10',
    capacite_max: 20,
    places_restantes: 0,
    type_examen: 'les_deux',
  }),
  ev(3, {
    titre: 'Saint-Louis',
    date_event: '2090-03-10',
    publication: 'brouillon',
    pour_conducteurs: true,
  }),
  ev(4, {
    titre: 'Dakar',
    statut: 'en_cours',
    date_event: aujourdhui(),
    capacite_max: null,
    places_restantes: null,
    type_examen: 'enfant',
  }),
  ev(5, { titre: 'Touba', statut: 'termine', date_event: '2020-01-10' }),
  ev(6, { titre: 'Fatick', statut: 'annule', date_event: '2020-01-05' }),
];

let evenements: EventStaff[];
let statsDemandees: string[];

beforeEach(() => {
  seConnecter('STAFF');
  allerVers('/gestion/evenements?');
  routeur.replace.mockClear();
  evenements = EVENEMENTS;
  statsDemandees = [];
  server.use(
    http.get(`${env.API_URL}/events/`, () =>
      HttpResponse.json({
        count: evenements.length,
        next: null,
        previous: null,
        results: evenements,
      }),
    ),
    http.get(`${env.API_URL}/events/:id/statistiques/`, ({ params }) => {
      statsDemandees.push(String(params.id));
      return HttpResponse.json({
        inscrits: 9,
        presents: 11,
        absents: 0,
        annules: 2,
        total: 22,
        taux_presence: 0,
      });
    }),
  );
});

const titres = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const ligne = async (name: string) =>
  (await screen.findByRole('heading', { level: 3, name })).closest(
    'li',
  ) as HTMLElement;

describe('la liste', () => {
  test('montre tout, en cours d’abord, avec le résumé', async () => {
    rendrePage(<EvenementsPage />);
    await ligne('Thiès');

    expect(titres()).toEqual([
      'Dakar',
      'Thiès',
      'Mbour',
      'Saint-Louis',
      'Touba',
      'Fatick',
    ]);
    expect(
      screen.getByText("1 en cours aujourd'hui · 3 planifiés"),
    ).toBeInTheDocument();
  });

  test('chaque ligne dit l’état, le public, le lieu et le remplissage', async () => {
    rendrePage(<EvenementsPage />);

    const thies = await ligne('Thiès');
    expect(within(thies).getByText('Planifié')).toBeInTheDocument();
    expect(within(thies).getByText('Adultes')).toBeInTheDocument();
    expect(within(thies).getByText('Mairie de Thiès')).toBeInTheDocument();
    expect(thies).toHaveTextContent('Inscrits12 sur 50');

    const mbour = await ligne('Mbour');
    expect(within(mbour).getByText('Adultes et enfants')).toBeInTheDocument();
    expect(mbour).toHaveTextContent('20 sur 20 · plein');

    const saintLouis = await ligne('Saint-Louis');
    expect(within(saintLouis).getByText('Brouillon')).toBeInTheDocument();
    expect(within(saintLouis).getByText('Conducteurs')).toBeInTheDocument();
  });

  test('en cours : la jauge compte les présents parmi les inscrits', async () => {
    rendrePage(<EvenementsPage />);
    const dakar = await ligne('Dakar');
    expect(dakar).toHaveTextContent(/Aujourd'hui, /);
    await waitFor(() => expect(dakar).toHaveTextContent('Présents11 sur 20'));
    // Une lecture par événement en cours, aucune pour les autres.
    expect(statsDemandees).toEqual(['4']);
  });

  test.each([
    [/^Planifiés 3/, ['Thiès', 'Mbour', 'Saint-Louis'], 'planifies'],
    [/^En cours 1/, ['Dakar'], 'en_cours'],
    [/^Passés 2/, ['Touba', 'Fatick'], 'passes'],
  ])('filtre %s', async (name, attendus, adresse) => {
    const user = rendrePage(<EvenementsPage />);
    await ligne('Thiès');
    await user.click(screen.getByRole('button', { name }));
    expect(titres()).toEqual(attendus);
    expect(routeur.replace).toHaveBeenCalledWith(
      `/gestion/evenements?statut=${adresse}`,
      { scroll: false },
    );
  });

  test('un filtre vide propose de tout revoir', async () => {
    evenements = [EVENEMENTS[0]];
    allerVers('/gestion/evenements?statut=en_cours');
    const user = rendrePage(<EvenementsPage />);
    expect(
      await screen.findByText('Aucun événement dans cet état.'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Voir tous les événements' }),
    );
    expect(await ligne('Thiès')).toBeInTheDocument();
  });

  test('un échec de chargement ne se présente pas comme une liste vide', async () => {
    server.use(
      http.get(
        `${env.API_URL}/events/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    rendrePage(<EvenementsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Les événements n'ont pas pu être chargés.",
    );
    expect(screen.queryByText(/Aucun événement/)).not.toBeInTheDocument();
  });
});

describe('qui a l’écran', () => {
  test.each(['DOCTEUR', 'STAFF', 'SUPERUSER'] as const)(
    '%s crée et ouvre les inscrits',
    async (role) => {
      seConnecter(role);
      rendrePage(<EvenementsPage />);
      expect(
        await screen.findByRole('link', { name: 'Inscrits : Thiès' }),
      ).toHaveAttribute('href', '/gestion/evenements/1/inscriptions');
      expect(
        screen.getByRole('link', { name: 'Nouvel événement' }),
      ).toHaveAttribute('href', '/gestion/evenements/nouveau');
    },
  );

  test.each(['TECHNICIEN', 'DATA_ENTRY', 'ADMIN'] as const)(
    '%s ne l’a pas',
    async (role) => {
      seConnecter(role);
      rendrePage(<EvenementsPage />);
      expect(
        await screen.findByText(/Gérer les événements/),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'Nouvel événement' }),
      ).not.toBeInTheDocument();
    },
  );
});
