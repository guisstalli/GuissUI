import { describe, expect, it } from 'vitest';

import {
  extraireMesuresManquantes,
  MESURES_LABELS,
  MOTIF_DOSSIER_PAPIER,
} from '../mesures-non-faites';

describe('extraireMesuresManquantes', () => {
  it('lit les mesures exigées sans motif dans une erreur de finalisation', () => {
    const erreur = Object.assign(new Error('Finalisation impossible'), {
      status: 400,
      data: {
        detail: 'Finalisation impossible : précisez un motif…',
        mesures_manquantes: ['pachymetrie', 'tension'],
      },
    });
    expect(extraireMesuresManquantes(erreur)).toEqual([
      'pachymetrie',
      'tension',
    ]);
  });

  it('renvoie null pour toute autre erreur (400 sans mesures, réseau, texte)', () => {
    expect(extraireMesuresManquantes(new Error('réseau'))).toBeNull();
    expect(
      extraireMesuresManquantes({ data: { detail: 'Examen introuvable' } }),
    ).toBeNull();
    expect(extraireMesuresManquantes({ data: 'Bad Gateway' })).toBeNull();
    expect(
      extraireMesuresManquantes({ data: { mesures_manquantes: [] } }),
    ).toBeNull();
    expect(extraireMesuresManquantes(null)).toBeNull();
  });

  it('le motif « dossier papier » garde le libellé stable attendu par l API', () => {
    // Les agrégats par campagne comptent à part ce libellé exact.
    expect(MOTIF_DOSSIER_PAPIER).toBe('Non disponible sur le dossier papier');
  });

  it('nomme les dix mesures du protocole', () => {
    expect(Object.keys(MESURES_LABELS)).toHaveLength(10);
  });
});
