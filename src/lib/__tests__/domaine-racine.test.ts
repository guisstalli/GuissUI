import { describe, expect, test } from 'vitest';

import { accueilDomaineRacine } from '../domaine-racine';

const APP = 'https://app.guisstalli.com';
const RENDEZ_VOUS = `${APP}/public/rendez-vous`;

describe('accueilDomaineRacine', () => {
  test.each([
    ['guisstalli.com', 'https://site.guisstalli.com'],
    ['GUISSTALLI.com:443', 'https://site.guisstalli.com'],
    ['www.guisstalli.com', 'https://guisstalli.com'],
  ])('%s renvoie vers le site public %s', (hote, site) => {
    expect(accueilDomaineRacine(hote, site, APP)).toBe(`${site}/`);
  });

  test.each([
    ['sans adresse de site public', undefined],
    ['si le site public est le domaine demandé', 'https://guisstalli.com'],
  ])('%s, renvoie vers la prise de rendez-vous', (_cas, site) => {
    expect(accueilDomaineRacine('guisstalli.com', site, APP)).toBe(RENDEZ_VOUS);
  });

  test.each(['app.guisstalli.com', 'localhost:3000', null])(
    '%s garde l’entrée du personnel',
    (hote) => {
      expect(
        accueilDomaineRacine(hote, 'https://site.guisstalli.com', APP),
      ).toBeNull();
    },
  );
});
