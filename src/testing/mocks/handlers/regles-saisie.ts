import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';

/** Bornes de saisie et motifs de finalisation : mêmes valeurs que le repli de l'écran. */
export const reglesSaisieHandlers = [
  http.get(`${env.API_URL}/depistage/bornes-saisie/`, () =>
    HttpResponse.json({
      retinoscopie_focale: { min: -20, max: 15, unite: 'D' },
      sphere_prescrite: { min: -30, max: 30, unite: 'D' },
    }),
  ),
  http.get(`${env.API_URL}/depistage/protocole/motifs-mesures/`, () =>
    HttpResponse.json({
      mesures: [],
      motifs_predefinis: [],
      motifs_biomicroscopie: [
        { code: 'non_examinable', libelle: 'Non examinable' },
        { code: 'prothese', libelle: 'Prothèse' },
        {
          code: 'dossier_papier',
          libelle: 'Non disponible sur le dossier papier',
        },
      ],
    }),
  ),
];
