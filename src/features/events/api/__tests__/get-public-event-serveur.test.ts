import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import {
  eventsHandlers,
  mockPublicEvents,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';

import {
  getPublicEventServeur,
  imageDePartage,
} from '../get-public-event-serveur';

const SLUG = mockPublicEvents[0]!.slug;

describe('getPublicEventServeur', () => {
  beforeEach(() => server.use(...eventsHandlers));

  test('rend la journée', async () => {
    expect((await getPublicEventServeur(SLUG))?.titre).toBe(
      mockPublicEvents[0]!.titre,
    );
  });

  test('rend null pour une journée absente, illisible, ou une API en panne', async () => {
    expect(await getPublicEventServeur('absente')).toBeNull();
    server.use(
      http.get(`${env.API_URL}/events/public/:slug/`, () =>
        HttpResponse.json({ titre: 3 }),
      ),
    );
    expect(await getPublicEventServeur(SLUG)).toBeNull();
    server.use(
      http.get(`${env.API_URL}/events/public/:slug/`, () =>
        HttpResponse.error(),
      ),
    );
    expect(await getPublicEventServeur(SLUG)).toBeNull();
  });
});

describe('imageDePartage', () => {
  test('remplace l’hôte interne par l’adresse publique de l’API', () => {
    expect(
      imageDePartage('http://django:8000/api/v1/events/images/a/1600.webp'),
    ).toBe(`${env.API_URL}/events/images/a/1600.webp`);
    expect(imageDePartage('https://a.test/x.webp')).toBe(
      'https://a.test/x.webp',
    );
  });
});
