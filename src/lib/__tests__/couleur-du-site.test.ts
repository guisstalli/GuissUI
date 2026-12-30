import { http, HttpResponse } from 'msw';

import { server } from '@/testing/mocks/server';

import { couleurDuSite } from '../couleur-du-site';

const ADRESSE = 'https://site.exemple.test/api/v1/apparence';

test('suit la couleur choisie sur le site public', async () => {
  server.use(http.get(ADRESSE, () => HttpResponse.json({ couleur: 'noir' })));
  await expect(couleurDuSite()).resolves.toBe('noir');
});

test.each([
  ['site injoignable', () => HttpResponse.error()],
  ['ancienne version du site', () => new HttpResponse(null, { status: 404 })],
  ['valeur inconnue', () => HttpResponse.json({ couleur: 'vert' })],
])('reste en bleu : %s', async (_cas, repondre) => {
  server.use(http.get(ADRESSE, repondre));
  await expect(couleurDuSite()).resolves.toBe('bleu');
});
