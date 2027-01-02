import type { OrdonnanceListItem } from '../api/ordonnances';

import { ecrireNombre, ecrireVerre } from './mesures-du-jour';
import {
  normalizeMedicaments,
  OEIL_LABELS,
  type PrescriptionData,
} from './ordonnance-schema';

/** « OD −1,25 · OG −2,00 · DP 62 mm » ; `null` si rien n'est écrit. */
export const ecrireCorrection = (
  correction: NonNullable<PrescriptionData['correction_optique']>,
): string | null => {
  const morceaux = (['od', 'og'] as const).flatMap((oeil) => {
    const { sphere, cylindre, axe } = correction[oeil] ?? {};
    const verre = ecrireVerre(sphere, cylindre, axe);
    return verre === null ? [] : [`${oeil.toUpperCase()} ${verre}`];
  });
  const additions = (['od', 'og'] as const).flatMap((oeil) => {
    const addition = ecrireVerre(correction[`addition_${oeil}`], null, null);
    return addition === null ? [] : [`${oeil.toUpperCase()} ${addition}`];
  });
  if (additions.length > 0) morceaux.push(`addition ${additions.join(', ')}`);
  if (correction.dp) morceaux.push(`DP ${ecrireNombre(correction.dp)} mm`);
  return morceaux.length > 0 ? morceaux.join(' · ') : null;
};

/** Ancien `NA` : l'API n'y écrit aucun œil, l'écran n'en invente pas. */
const sansOeil = (
  ligne: NonNullable<PrescriptionData['medicaments']>[number] | undefined,
): boolean => (ligne?.oeil ?? ligne?.oeil_concerne) === 'NA';

/** Le contenu d'une ordonnance enregistrée, une phrase par ligne. */
export function lignesOrdonnance(ordonnance: OrdonnanceListItem): string[] {
  const donnees = (ordonnance.prescription_data ?? {}) as PrescriptionData;
  const optique = ordonnance.type_ordonnance === 'OPTIQUE';
  const correction =
    optique && donnees.correction_optique
      ? ecrireCorrection(donnees.correction_optique)
      : null;
  const notes = donnees.notes_generales || ordonnance.notes_generales;
  const rdv = donnees.prochain_rdv || ordonnance.prochain_rdv;
  return [
    ...(correction ? [`Correction optique : ${correction}`] : []),
    ...normalizeMedicaments(donnees.medicaments).map((m, i) =>
      [
        `${[m.nom_prescrit, m.dosage].filter(Boolean).join(' ')} : ${m.posologie}`,
        m.duree_jours && `${m.duree_jours} jours`,
        !sansOeil(donnees.medicaments?.[i]) && OEIL_LABELS[m.oeil],
        m.quantite,
        m.instructions,
      ]
        .filter(Boolean)
        .join(', '),
    ),
    ...(notes ? [`${optique ? 'Options' : 'Instructions'} : ${notes}`] : []),
    ...(rdv ? [`Prochain RDV : ${rdv}`] : []),
  ];
}

/** « prescrite par Awa Sarr » ; rien si l'API ne connaît pas le prescripteur. */
export function prescripteur(ordonnance: OrdonnanceListItem): string | null {
  const { first_name = '', last_name = '' } = ordonnance.medecin ?? {};
  const nom = `${first_name} ${last_name}`.trim();
  return nom ? `prescrite par ${nom}` : null;
}
