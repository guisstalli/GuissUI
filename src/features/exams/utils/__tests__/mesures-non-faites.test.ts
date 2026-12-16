import { describe, expect, it } from 'vitest';

import {
  estBiomicroscopieParOeil,
  extraireMesuresManquantes,
  MESURES_LABELS,
  MOTIF_DOSSIER_PAPIER,
  MOTIFS_BIOMICROSCOPIE,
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

  it('nomme les dix mesures du protocole et les deux yeux de la biomicroscopie', () => {
    const codes = Object.keys(MESURES_LABELS);
    expect(codes).toHaveLength(12);
    expect(codes).toEqual(
      expect.arrayContaining(['biomicroscopie_od', 'biomicroscopie_og']),
    );
  });

  it('PRE-1 : trois motifs pour un œil non fait, dont le libellé stable du papier', () => {
    expect(MOTIFS_BIOMICROSCOPIE.map((m) => m.libelle)).toEqual([
      'Non examinable',
      'Prothèse',
      MOTIF_DOSSIER_PAPIER,
    ]);
    expect(estBiomicroscopieParOeil('biomicroscopie_od')).toBe(true);
    expect(estBiomicroscopieParOeil('biomicroscopie')).toBe(false);
  });
});
