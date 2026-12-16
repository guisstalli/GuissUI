import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';
import { DICTEE_CHAMPS } from '@/lib/dictee/champs';

/** Par défaut la dictée est indisponible (comme en production tant que l'interrupteur est fermé) : aucun micro dans les écrans existants. */
export const dicteeHandlers = [
  http.get(`${env.API_URL}/dictee/config/`, () =>
    HttpResponse.json({
      disponible: false,
      champs: [],
      duree_max_s: 120,
      langue: 'fr',
    }),
  ),
];

export const dicteeConfigDisponible = (
  champs: readonly string[] = DICTEE_CHAMPS,
) =>
  http.get(`${env.API_URL}/dictee/config/`, () =>
    HttpResponse.json({
      disponible: true,
      champs: [...champs],
      duree_max_s: 120,
      langue: 'fr',
    }),
  );
