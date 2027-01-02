import type { MedicalHistoryFormValues } from '../types/medical-history-schema';
import type { Antecedent, AntecedentCreate } from '../types/types';

export const ANTECEDENTS_VIERGES: MedicalHistoryFormValues = {
  has_antecedents: null,
  has_antecedents_medico_chirurgicaux: null,
  antecedents_medico_chirurgicaux: [],
  has_pathologie_ophtalmologique: null,
  pathologie_ophtalmologique: [],
  familial: [],
  autre_familial_detail: null,
  uses_screen: null,
  screen_time_hours_per_day: null,
  addiction: null,
  type_addiction: [],
  autre_addiction_detail: null,
  tabagisme_detail: null,
};

export const lireAntecedents = (
  a: Antecedent | null | undefined,
): MedicalHistoryFormValues => ({
  has_antecedents: a?.has_antecedents ?? null,
  has_antecedents_medico_chirurgicaux:
    a?.has_antecedents_medico_chirurgicaux ?? null,
  antecedents_medico_chirurgicaux: a?.antecedents_medico_chirurgicaux ?? [],
  has_pathologie_ophtalmologique: a?.has_pathologie_ophtalmologique ?? null,
  pathologie_ophtalmologique: a?.pathologie_ophtalmologique ?? [],
  familial: a?.familial ?? [],
  autre_familial_detail: a?.autre_familial_detail || null,
  uses_screen: a?.uses_screen ?? null,
  screen_time_hours_per_day: a?.screen_time_hours_per_day ?? null,
  addiction: a?.addiction ?? null,
  type_addiction: a?.type_addiction ?? [],
  autre_addiction_detail: a?.autre_addiction_detail || null,
  tabagisme_detail: a?.tabagisme_detail || null,
});

/** Ce qui est envoyé : un détail ne part jamais sans la réponse qui le porte. */
export function ecrireAntecedents(
  patientId: number,
  saisie: MedicalHistoryFormValues,
): AntecedentCreate {
  // « Non » explicite : l'API efface tout, on n'envoie rien de contradictoire.
  const data: MedicalHistoryFormValues =
    saisie.has_antecedents === false
      ? {
          ...ANTECEDENTS_VIERGES,
          has_antecedents: false,
          has_antecedents_medico_chirurgicaux: false,
          has_pathologie_ophtalmologique: false,
          addiction: false,
        }
      : saisie;
  const {
    has_antecedents_medico_chirurgicaux: medico,
    has_pathologie_ophtalmologique: ophtalmo,
    uses_screen: ecran,
    addiction,
  } = data;
  return {
    patient: patientId,
    has_antecedents: data.has_antecedents,
    has_antecedents_medico_chirurgicaux: medico,
    antecedents_medico_chirurgicaux: medico
      ? data.antecedents_medico_chirurgicaux
      : [],
    has_pathologie_ophtalmologique: ophtalmo,
    pathologie_ophtalmologique: ophtalmo ? data.pathologie_ophtalmologique : [],
    familial: data.familial,
    autre_familial_detail: data.familial.includes('OTHER')
      ? data.autre_familial_detail
      : null,
    uses_screen: ecran,
    screen_time_hours_per_day: ecran ? data.screen_time_hours_per_day : null,
    addiction,
    type_addiction: addiction ? data.type_addiction : [],
    autre_addiction_detail:
      addiction && data.type_addiction.includes('AUTRES')
        ? data.autre_addiction_detail
        : null,
    tabagisme_detail:
      addiction && data.type_addiction.includes('TABAGISME')
        ? data.tabagisme_detail
        : null,
  };
}

/** Une réponse ou une liste est remplie sous la question générale. */
export const aDesDetails = (v: MedicalHistoryFormValues): boolean =>
  [
    v.has_antecedents_medico_chirurgicaux,
    v.has_pathologie_ophtalmologique,
    v.uses_screen,
    v.addiction,
  ].some((reponse) => typeof reponse === 'boolean') || v.familial.length > 0;
