import { z } from 'zod';

export const DOMMAGE_CORPOREL_VALUES = [
  'itt 1 semaine',
  'itt 2 à 3 semaines',
  'itt supérieur à 3 semaines',
] as const;
export const DOMMAGE_MATERIEL_VALUES = [
  'LEGER',
  'MODERE',
  'IMPORTANT',
] as const;

export const DOMMAGE_CORPOREL_LABELS: Record<string, string> = {
  'itt 1 semaine': '1 semaine',
  'itt 2 à 3 semaines': '2 à 3 semaines',
  'itt supérieur à 3 semaines': 'Supérieur à 3 semaines',
};
export const DOMMAGE_MATERIEL_LABELS: Record<string, string> = {
  LEGER: 'Léger',
  MODERE: 'Modéré',
  IMPORTANT: 'Important',
};

/** Accidents tels que l'API les renvoie : tous optionnels (fiche sans accident connu). */
export const DriverAccidentsSchema = z.object({
  nombre_accidents: z.number().nullable().optional(),
  date_dernier_accident: z.string().nullable().optional(),
  tranche_horaire: z.string().nullable().optional(),
  corporel_dommage: z.boolean().nullable().optional(),
  corporel_dommage_type: z.string().nullable().optional(),
  materiel_dommage: z.boolean().nullable().optional(),
  materiel_dommage_type: z.string().nullable().optional(),
  accidents_confirmes_le: z.string().nullable().optional(),
});

export type DriverAccidents = z.infer<typeof DriverAccidentsSchema>;

/**
 * Saisie des accidents. Le type d'un dommage n'a de sens que si le dommage est
 * « oui » : l'API refuse l'incohérence, le formulaire l'empêche en amont.
 */
export const DriverAccidentsInputSchema = z
  .object({
    nombre_accidents: z.number().int().min(0).nullable(),
    date_dernier_accident: z.string().nullable(),
    tranche_horaire: z.string().max(100).nullable(),
    corporel_dommage: z.boolean().nullable(),
    corporel_dommage_type: z.enum(DOMMAGE_CORPOREL_VALUES).nullable(),
    materiel_dommage: z.boolean().nullable(),
    materiel_dommage_type: z.enum(DOMMAGE_MATERIEL_VALUES).nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.nombre_accidents === 0 && data.date_dernier_accident) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Zéro accident est incompatible avec une date de dernier accident',
        path: ['nombre_accidents'],
      });
    }
  });

/** À l'examen : la précision d'un dommage est exigée, la personne est présente. */
export const DriverAccidentsExamenSchema =
  DriverAccidentsInputSchema.superRefine((data, ctx) => {
    if (data.corporel_dommage && !data.corporel_dommage_type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choisissez la durée de l'ITT.",
        path: ['corporel_dommage_type'],
      });
    }
    if (data.materiel_dommage && !data.materiel_dommage_type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Choisissez la gravité.',
        path: ['materiel_dommage_type'],
      });
    }
  });

export type DriverAccidentsInput = z.infer<typeof DriverAccidentsInputSchema>;
