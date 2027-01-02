import type { Rappel } from '../api/rappels';
import type { TypeExamen } from '../api/valider-conclusion';

import {
  ecrireCd,
  ecrireNombre,
  type ExamenDetailApi,
  RAPPEL_CHAMP_VISUEL,
  RAPPEL_GLAUCOME,
  refletDe,
} from './mesures-du-jour';

/**
 * Drapeaux rouges toujours visibles en tête de la conclusion (PRE-7). Le
 * glaucome et le champ visuel viennent des rappels de l'API : leurs seuils ne
 * sont pas recopiés ici.
 */
export function lignesSecurite(
  type: TypeExamen,
  examen: ExamenDetailApi,
  rappels: readonly Rappel[] = [],
): string[] {
  const reflet = refletDe(type, examen)?.reflet_pupillaire;
  const emis = (code: string) => rappels.some((rappel) => rappel.code === code);
  const esterman = examen.clinical_examen?.perimetry?.score_esternmen;
  return [
    ...(reflet === 'leucocorie'
      ? ["Leucocorie : adressez l'enfant à un spécialiste."]
      : []),
    ...(reflet === 'anormal'
      ? ["Reflet pupillaire anormal : adressez l'enfant à un spécialiste."]
      : []),
    ...(emis(RAPPEL_GLAUCOME)
      ? [`Haut risque de glaucome : rapport C/D ${ecrireCd(examen)}.`]
      : []),
    ...(emis(RAPPEL_CHAMP_VISUEL)
      ? [`Champ visuel déficitaire : Esterman ${ecrireNombre(esterman)} %.`]
      : []),
  ];
}

/** Ce qu'un compte sans accès à la conclusion doit savoir, sans aucune valeur. */
export function drapeauxReserves(
  type: TypeExamen,
  examen: ExamenDetailApi,
): string[] {
  const reflet = refletDe(type, examen)?.reflet_pupillaire;
  if (reflet === 'leucocorie') {
    return ['Leucocorie : drapeau rouge, signalé au médecin.'];
  }
  if (reflet === 'anormal') {
    return ['Reflet pupillaire anormal : drapeau rouge, signalé au médecin.'];
  }
  return [];
}
