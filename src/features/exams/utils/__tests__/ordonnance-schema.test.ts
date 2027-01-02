import { describe, expect, it } from 'vitest';

import { MedicamentSchema } from '../ordonnance-schema';

describe('MedicamentSchema — œil concerné', () => {
  it.each(['COLLYRE', 'POMMADE'])(
    'accepte « les deux yeux » pour la forme %s, comme l’API',
    (forme_galenique) => {
      const resultat = MedicamentSchema.safeParse({
        nom_prescrit: 'Larmes artificielles',
        forme_galenique,
        oeil: 'ODG',
        posologie: '1 goutte matin et soir',
      });
      expect(resultat.success).toBe(true);
    },
  );
});
