import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../../types/api-schemas';
import {
  ongletsTechniquesEnfant,
  statutExamenAdulte,
  statutExamenEnfant,
} from '../statut-sections';

const adulte = (examen: object) => examen as unknown as ExamenAdultDetailApi;
const enfant = (examen: object) => examen as unknown as ExamenChildDetailApi;

describe('sections cochées', () => {
  it('adulte : une seule mesure ne coche pas les autres, et 0 est une mesure', () => {
    const statut = statutExamenAdulte(
      adulte({
        technical_examen: {
          visual_acuity: { avsc_od: 0 },
          ocular_tension: { od: null, og: null },
        },
        clinical_examen: null,
      }),
      1,
    );
    expect(statut.technical).toEqual({
      acuity: true,
      refraction: false,
      tension: false,
      pachymetry: false,
    });
    expect(statut.clinical.attachments).toBe(true);
    expect(statut.conclusion).toBe(false);
  });

  it('adulte : la biomicroscopie demande les deux segments des deux yeux', () => {
    const oeil = {
      bp_sg_anterieur: { segment: 'NORMAL' },
      bp_sg_posterieur: { segment: 'NORMAL' },
    };
    const examen = (og: object | null) =>
      adulte({ technical_examen: null, clinical_examen: { od: oeil, og } });
    expect(statutExamenAdulte(examen(null), 0).clinical.biomicroscopy).toBe(
      false,
    );
    expect(statutExamenAdulte(examen(oeil), 0).clinical.biomicroscopy).toBe(
      true,
    );
  });

  // Champs exigés par l'API à la fin de l'examen (protocole.py).
  const ANNEXES = {
    visual_acuity: { parinaud_od: 4, porte_lunettes: true, avac_odg: 8 },
    refraction: { dp: 62, od_a: 90, retinoscopie_focale_h: 2 },
    pachymetry: { cto_od: 15 },
  };

  it('une valeur annexe ne coche pas la mesure', () => {
    expect(
      statutExamenAdulte(
        adulte({ technical_examen: ANNEXES, clinical_examen: null }),
        0,
      ).technical,
    ).toEqual({
      acuity: false,
      refraction: false,
      tension: false,
      pachymetry: false,
    });
    expect(ongletsTechniquesEnfant(enfant(ANNEXES))).toEqual({
      acuity: false,
      refraction: false,
      tension: false,
    });
  });

  it.each([
    ['visual_acuity', 'avsc_odg', 'acuity'],
    ['visual_acuity', 'avac_og', 'acuity'],
    ['refraction', 'og_c', 'refraction'],
    ['refraction', 'od_s', 'refraction'],
    ['ocular_tension', 'og', 'tension'],
    ['pachymetry', 'od', 'pachymetry'],
  ] as const)('%s.%s coche la mesure, même à 0', (composant, champ, cle) => {
    const mesures = { [composant]: { [champ]: 0 } };
    expect(
      statutExamenAdulte(
        adulte({ technical_examen: mesures, clinical_examen: null }),
        0,
      ).technical[cle],
    ).toBe(true);
  });

  it('enfant : un examen vide n’a rien de coché', () => {
    expect(
      statutExamenEnfant(
        enfant({
          visual_acuity: { avsc_od: null, correction: false },
          vision_binoculaire: { id: 1, hirschberg_type: null },
          reflet_pupillaire: null,
          fo: '',
          clinical_examen: null,
        }),
      ),
    ).toEqual({
      technical: false,
      clinical: false,
      complementary: false,
      conclusion: false,
    });
  });
});
