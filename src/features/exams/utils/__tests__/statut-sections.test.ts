import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../../types/api-schemas';
import { statutExamenAdulte, statutExamenEnfant } from '../statut-sections';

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
