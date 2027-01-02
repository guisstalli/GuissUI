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

/** Accidents à écrire. `null` : non renseigné, jamais « non ». */
export interface DriverAccidentsInput {
  nombre_accidents: number | null;
  date_dernier_accident: string | null;
  corporel_dommage: boolean | null;
  corporel_dommage_type: (typeof DOMMAGE_CORPOREL_VALUES)[number] | null;
  materiel_dommage: boolean | null;
  materiel_dommage_type: (typeof DOMMAGE_MATERIEL_VALUES)[number] | null;
}
