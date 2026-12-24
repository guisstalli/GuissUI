import { describe, expect, test } from 'vitest';

import { erreursParChamp } from '../erreurs-formulaire';

describe('erreursParChamp', () => {
  test('lit les champs, même imbriqués', () => {
    const data = {
      message: 'Validation error',
      extra: {
        fields: {
          phone_number: ['Numéro invalide.', 'Autre.'],
          driver_data: { type_permis: ['Requis.'] },
          vide: [],
        },
      },
    };
    expect(erreursParChamp({ data })).toEqual({
      phone_number: 'Numéro invalide. Autre.',
      'driver_data.type_permis': 'Requis.',
    });
    expect(erreursParChamp({ data: { detail: { nom: 'Requis.' } } })).toEqual({
      nom: 'Requis.',
    });
  });

  test.each([
    null,
    new Error('réseau'),
    { data: 'texte' },
    { data: { detail: 'Complet.' } },
    { data: { detail: [1] } },
    { data: { detail: { a: 3 } } },
  ])('ne trouve aucun champ dans %j', (erreur) => {
    expect(erreursParChamp(erreur)).toEqual({});
  });
});
