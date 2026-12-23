import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';

import GestionEvenementsPage from '@/app/gestion/evenements/page';
import { env } from '@/config/env';
import type { EventStaff } from '@/features/events/types/schemas';
import {
  mockImageEvenement,
  mockStaffEvents,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, within } from '@/testing/test-utils';

vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => children,
}));

const ev = (id: number, partiel: Partial<EventStaff>): EventStaff => ({
  ...mockStaffEvents[0],
  id,
  slug: `ev-${id}`,
  date_event: '2090-01-10',
  pour_conducteurs: false,
  ...partiel,
});

const EVENEMENTS = [
  ev(1, {
    titre: 'Journée de Thiès',
    affiche: mockImageEvenement,
    capacite_max: 150,
    places_restantes: 42,
  }),
  ev(2, {
    titre: 'Mairie de Mbour',
    lieu: 'Mbour',
    capacite_max: 10,
    places_restantes: 0,
  }),
  ev(3, { titre: 'Projet Saint-Louis', publication: 'brouillon' }),
  ev(4, { titre: 'Gare de Dakar', statut: 'en_cours', capacite_max: null }),
  ev(5, { titre: 'Marché de Touba', statut: 'termine' }),
  ev(6, { titre: 'École de Fatick', statut: 'annule' }),
];

function rendre() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(['my-capabilities'], {
    capabilities: [],
    is_superuser: false,
  });
  rtlRender(
    <QueryClientProvider client={client}>
      <GestionEvenementsPage />
    </QueryClientProvider>,
  );
}

const servir = (results: EventStaff[]) =>
  server.use(
    http.get(`${env.API_URL}/events/`, () =>
      HttpResponse.json({
        count: results.length,
        next: null,
        previous: null,
        results,
      }),
    ),
  );

const titres = () =>
  screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('Liste des événements', () => {
  test('montre d’abord les événements à venir, avec leur remplissage', async () => {
    servir(EVENEMENTS);
    rendre();

    const lien = await screen.findByRole('link', { name: 'Journée de Thiès' });
    expect(titres()).toEqual(['Journée de Thiès', 'Mairie de Mbour']);
    const carte = lien.closest('li') as HTMLElement;
    expect(within(carte).getByText('108 inscrits')).toBeVisible();
    expect(within(carte).getByText('Publié')).toBeVisible();
    expect(screen.getByText('Complet')).toBeVisible();
  });

  test.each([
    [/^En cours/, 'Gare de Dakar', 'Sans limite de places'],
    [/^Passés/, 'Marché de Touba', 'Terminé'],
    [/^Brouillons/, 'Projet Saint-Louis', 'Non visible sur le site'],
    [/^Annulés/, 'École de Fatick', 'Annulé'],
  ])('filtre %s', async (filtre, titre, detail) => {
    servir(EVENEMENTS);
    rendre();
    await screen.findByRole('link', { name: 'Journée de Thiès' });

    await userEvent.click(screen.getByRole('button', { name: filtre }));

    expect(titres()).toEqual([titre]);
    expect(screen.getByText(detail)).toBeVisible();
  });

  test('un événement retiré du site garde son nombre d’inscrits', async () => {
    servir([
      ev(7, {
        titre: 'Journée retirée',
        publication: 'brouillon',
        capacite_max: 150,
        places_restantes: 42,
      }),
    ]);
    rendre();
    await userEvent.click(
      await screen.findByRole('button', { name: /^Brouillons/ }),
    );

    expect(await screen.findByText('Non visible sur le site')).toBeVisible();
    expect(screen.getByText('108 inscrits')).toBeVisible();
  });

  test('cherche par titre ou lieu, sans tenir compte des accents', async () => {
    servir(EVENEMENTS);
    rendre();
    await screen.findByRole('link', { name: 'Journée de Thiès' });
    const champ = screen.getByRole('searchbox', {
      name: 'Chercher un événement',
    });

    await userEvent.type(champ, 'mbour');
    expect(titres()).toEqual(['Mairie de Mbour']);

    await userEvent.type(champ, 'xyz');
    expect(
      screen.getByText('Aucun événement ne correspond dans cette liste'),
    ).toBeVisible();
  });

  test('un échec de chargement ne se présente pas comme une liste vide', async () => {
    server.use(
      http.get(
        `${env.API_URL}/events/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    rendre();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Les événements n’ont pas pu être chargés.',
    );
    servir(EVENEMENTS);
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('link', { name: 'Journée de Thiès' }),
    ).toBeVisible();
  });
});
