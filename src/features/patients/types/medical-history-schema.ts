import * as z from 'zod';

import { FamilialEnum, TypeAddictionEnum } from './schemas';

const PRECISEZ = 'Précisez, ou répondez « Non ».';
const PRECISEZ_AUTRE = 'Précisez (exigé quand « Autre » est coché).';

/**
 * Antécédents d'un patient.
 *
 * Miroir de `Antecedents.clean()` (apps/depistage/models/patient.py) : dès
 * qu'une case est cochée, le serveur exige la précision correspondante. Ces
 * règles manquaient ici (audit du 17/09/2026) — l'enregistrement partait et
 * revenait en 400, sans champ désigné à l'écran.
 *
 * Sorti du composant pour être testable : le fichier du formulaire n'exportait
 * pas son schéma.
 */
export const medicalHistorySchema = z
  .object({
    // Sans valeur par défaut et non bloquant (C25) : null = « non renseigné ».
    has_antecedents: z.boolean().nullable(),
    // Chaque question a sa réponse : null = pas de réponse, jamais « non ».
    has_antecedents_medico_chirurgicaux: z.boolean().nullable(),
    antecedents_medico_chirurgicaux: z.array(z.string().max(255)),
    has_pathologie_ophtalmologique: z.boolean().nullable(),
    pathologie_ophtalmologique: z.array(z.string().max(255)),
    familial: z.array(FamilialEnum),
    autre_familial_detail: z.string().max(255).nullable().optional(),
    uses_screen: z.boolean().nullable(),
    screen_time_hours_per_day: z
      .number()
      .int("Un nombre entier d'heures, de 0 à 24.")
      .min(0, 'Valeur impossible : de 0 à 24 heures.')
      .max(24, 'Valeur impossible : de 0 à 24 heures.')
      .nullable()
      .optional(),
    // Addictions (conducteurs)
    addiction: z.boolean().nullable(),
    type_addiction: z.array(TypeAddictionEnum),
    autre_addiction_detail: z.string().max(255).nullable().optional(),
    tabagisme_detail: z.string().max(50).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    // « Non » explicite : le serveur efface tout, il n'y a rien à exiger.
    if (data.has_antecedents === false) return;

    const exiger = (path: string, message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

    if (
      data.has_antecedents_medico_chirurgicaux &&
      data.antecedents_medico_chirurgicaux.length === 0
    ) {
      exiger('antecedents_medico_chirurgicaux', PRECISEZ);
    }
    if (
      data.has_pathologie_ophtalmologique &&
      data.pathologie_ophtalmologique.length === 0
    ) {
      exiger('pathologie_ophtalmologique', PRECISEZ);
    }
    if (data.uses_screen && data.screen_time_hours_per_day == null) {
      exiger(
        'screen_time_hours_per_day',
        "Précisez le nombre d'heures, ou répondez « Non ».",
      );
    }
    if (data.addiction) {
      if (data.type_addiction.length === 0) {
        exiger(
          'type_addiction',
          'Cochez au moins une addiction, ou répondez « Non ».',
        );
      }
      if (
        data.type_addiction.includes('AUTRES') &&
        !data.autre_addiction_detail?.trim()
      ) {
        exiger('autre_addiction_detail', PRECISEZ_AUTRE);
      }
    }
  })
  .refine(
    (data) => {
      if (data.has_antecedents === false) return true;
      if (data.familial.includes('OTHER')) {
        return (
          data.autre_familial_detail &&
          data.autre_familial_detail.trim().length > 0
        );
      }
      return true;
    },
    {
      message: PRECISEZ_AUTRE,
      path: ['autre_familial_detail'],
    },
  );

export type MedicalHistoryFormValues = z.infer<typeof medicalHistorySchema>;
