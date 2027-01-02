import { EXAMEN_ENFANT } from '../../hooks/__tests__/serveur-examen';
import type {
  AlerteSaisieApi,
  ExamenChildDetailApi,
} from '../../types/api-schemas';
import { alertesNonMontrees } from '../alertes-enfant';
import { avisMyopie } from '../avis-refraction';

const MYOPIE = { od_sphere: -3.5, od_cylinder: 0 };

it('une myopie forte avec 10/10 : chez l’enfant, l’avis parle du cycloplégique', () => {
  const avis = (enfant: boolean) =>
    avisMyopie(MYOPIE, { avsc_od: 10 }, 'od', enfant);
  expect(avis(true)).toMatch(/sans cycloplégique/);
  expect(avis(false)).not.toMatch(/cycloplégique/);
});

describe('alertes du serveur chez l’enfant', () => {
  const restantes = (alertes: AlerteSaisieApi[], donnees: object = {}) =>
    alertesNonMontrees({
      ...EXAMEN_ENFANT,
      ...donnees,
      alertes_saisie: alertes,
    } as unknown as ExamenChildDetailApi).map(({ message }) => message);

  it('un avis déjà écrit sous le champ ne se répète pas', () => {
    expect(
      restantes(
        [
          { code: 'tension_a_confirmer', oeil: 'od', message: 'Tension OD' },
          {
            code: 'acuite_dix_dixiemes_myopie',
            oeil: 'od',
            message: 'Myopie OD',
          },
        ],
        {
          ocular_tension: { od: '32', og: '15' },
          visual_acuity: { avsc_od: '10' },
          refraction: { od_s: '-3.500', od_c: '0.000' },
        },
      ),
    ).toEqual([]);
  });

  it('une alerte que l’écran ne montre pas reste dite', () => {
    expect(
      restantes([
        // Seuil abaissé dans les réglages : 14 mmHg n'a pas d'avis à l'écran.
        { code: 'tension_a_confirmer', oeil: 'od', message: 'Tension OD' },
        { code: 'controle_nouveau', message: 'Contrôle inconnu' },
      ]),
    ).toEqual(['Tension OD', 'Contrôle inconnu']);
  });
});
