import { HttpResponse, http } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import type { EventPublic } from '@/features/events/types/schemas';
import { mockPublicEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import JourneesLayout from '../layout';
import JourneesPage from '../page';

const journee = (champs: Partial<EventPublic>): EventPublic => ({
  ...mockPublicEvents[1]!,
  date_event: '2999-01-16',
  places_restantes: 42,
  capacite_max: 150,
  ...champs,
});

const JOURNEES = [
  journee({ slug: 'annulee', titre: 'Journée de Mbour', statut: 'annule' }),
  journee({
    slug: 'gare',
    titre: 'Journée des conducteurs',
    pour_conducteurs: true,
    gratuit: true,
    ville: 'Thiès',
  }),
  journee({ slug: 'ecoles', titre: 'Journée des écoles' }),
  journee({
    slug: 'taxis',
    titre: 'Journée des taxis',
    pour_conducteurs: true,
    places_restantes: 0,
  }),
  journee({
    slug: 'mairie',
    titre: 'Journée de la mairie',
    type_examen: 'adulte',
    places_restantes: null,
    lien_inscription_externe: 'https://inscription.exemple.test/mairie',
  }),
];

function servir(resultats: EventPublic[]) {
  const demandes: URLSearchParams[] = [];
  server.use(
    http.get(`${env.API_URL}/events/public/`, ({ request }) => {
      demandes.push(new URL(request.url).searchParams);
      return HttpResponse.json({
        count: resultats.length,
        next: null,
        previous: null,
        results: resultats,
      });
    }),
  );
  return demandes;
}

const ouvrir = (passees?: string) =>
  rtlRender(
    <QueryWrapper>
      <JourneesLayout>
        <JourneesPage searchParams={{ passees }} />
      </JourneesLayout>
    </QueryWrapper>,
  );

describe('page Journées', () => {
  test('met la prochaine journée ouverte en tête, les autres dessous', async () => {
    servir(JOURNEES);
    ouvrir();
    expect(
      await screen.findByRole('link', { name: 'S’inscrire à cette journée' }),
    ).toHaveAttribute('href', '/public/evenements/gare/inscription');
    expect(screen.getByText(/La prochaine a lieu à Thiès/)).toHaveTextContent(
      '16 janvier',
    );
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(screen.getByRole('status')).toHaveTextContent(
      '4 journées affichées',
    );
  });

  test('une journée complète ou annulée ne propose pas de s’inscrire', async () => {
    servir(JOURNEES);
    ouvrir();
    expect(
      await screen.findByRole('link', {
        name: 'Voir la journée : Journée des taxis',
      }),
    ).toHaveAttribute('href', '/public/evenements/taxis');
    expect(
      screen.queryByRole('link', { name: 'S’inscrire : Journée des taxis' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText('Complet')).toHaveLength(2);
    expect(screen.getByText('Journée annulée')).toBeInTheDocument();
  });

  test('l’adresse externe remplace le formulaire', async () => {
    servir(JOURNEES);
    ouvrir();
    const lien = await screen.findByRole('link', {
      name: /^S’inscrire : Journée de la mairie/,
    });
    expect(lien).toHaveAttribute(
      'href',
      'https://inscription.exemple.test/mairie',
    );
    expect(lien).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Places sans limite')).toBeInTheDocument();
  });

  test('filtre par public', async () => {
    const user = userEvent.setup();
    servir(JOURNEES);
    ouvrir();
    const bouton = await screen.findByRole('button', { name: 'Conducteurs' });
    await user.click(bouton);
    expect(bouton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('article')).toHaveTextContent('Journée des taxis');
    expect(screen.getByRole('status')).toHaveTextContent('1 journée affichée');
  });

  test('montre les journées passées, sans inscription', async () => {
    const demandes = servir([journee({ date_event: '2020-01-01' })]);
    ouvrir('1');
    await screen.findByRole('article');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Journées passées' }),
    ).toBeInTheDocument();
    expect(demandes[0]!.get('passes')).toBe('1');
    expect(
      screen.queryByRole('link', { name: /S’inscrire/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voir les prochaines journées' }),
    ).toHaveAttribute('href', '/public/evenements');
  });

  test('le dit simplement quand rien n’est annoncé', async () => {
    servir([]);
    ouvrir();
    expect(
      await screen.findByText(/Aucune journée n’est annoncée/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voir les journées passées' }),
    ).toHaveAttribute('href', '/public/evenements?passees=1');
  });

  test('une panne se dit et se réessaie, jamais « aucune journée »', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${env.API_URL}/events/public/`, () => HttpResponse.error()),
    );
    ouvrir();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'n’ont pas pu être chargées',
    );
    expect(screen.queryByText(/Aucune journée/)).not.toBeInTheDocument();
    servir(JOURNEES);
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findAllByRole('article')).toHaveLength(4);
  });
});
