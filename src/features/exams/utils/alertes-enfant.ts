import type {
  AlerteSaisieApi,
  ExamenChildDetailApi,
} from '../types/api-schemas';

import { avisAcuite } from './avis-acuite';
import { avisAnisometropie, avisMyopie } from './avis-refraction';
import { avisTension } from './avis-tension';
import { blocsExamenEnfant } from './blocs-examen';

/** Le champ dit-il déjà ce que signale cette alerte, sur les valeurs enregistrées ? */
function dejaSousLeChamp(
  { code, oeil }: AlerteSaisieApi,
  examen: ExamenChildDetailApi,
): boolean {
  const { visualAcuity, refraction, ocularTension } = blocsExamenEnfant(examen);
  if (code === 'anisometropie') return !!avisAnisometropie(refraction ?? {});
  if (oeil !== 'od' && oeil !== 'og') return false;
  if (code === 'acuite_dix_dixiemes_myopie') {
    return !!avisMyopie(refraction ?? {}, visualAcuity ?? {}, oeil, true);
  }
  if (code === 'correction_moins_bonne') {
    return !!avisAcuite(visualAcuity ?? {}, 'avac', oeil);
  }
  if (code === 'tension_a_confirmer') {
    const mesure = ocularTension?.[oeil];
    return typeof mesure === 'number' && !!avisTension(mesure);
  }
  return false;
}

/**
 * Alertes du serveur que l'écran ne montre pas sous un champ : un contrôle que
 * l'app ne connaît pas encore, ou un seuil abaissé dans les réglages.
 */
export const alertesNonMontrees = (
  examen: ExamenChildDetailApi,
): AlerteSaisieApi[] =>
  (examen.alertes_saisie ?? []).filter(
    (alerte) => !dejaSousLeChamp(alerte, examen),
  );
