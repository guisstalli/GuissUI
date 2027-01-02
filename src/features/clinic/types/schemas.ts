import { z } from 'zod';

export const ClinicSettingsSchema = z.object({
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  email: z.string().email().or(z.literal('')),
  website: z.string().url().or(z.literal('')),
  logo: z.string().nullable(),
  numero_etablissement: z.string(),
  mentions_legales: z.string(),
  // Copie du registre des réglages, où ces valeurs se modifient.
  // null : aucune valeur réglée, un 0 sans stade sort de la moyenne LogMAR.
  logmar_zero_value: z.number().nullable(),
  adult_min_age: z.number(),
  driver_min_age: z.number(),
  // Effectif minimal affiché : en dessous, un nombre s'écrit « < 10 ».
  min_display_n: z.number().optional(),
  rupture_window_exams: z.number(),
  rupture_threshold_points: z.number(),
});

export const ClinicSettingsUpdateSchema = z.object({
  name: z.string().min(1, "Écrivez le nom de l'établissement.").max(255),
  address: z.string().optional().default(''),
  phone: z.string().max(30).optional().default(''),
  email: z.string().email('Courriel invalide.').or(z.literal('')).optional(),
  website: z
    .string()
    .url('Adresse web invalide, ex. https://exemple.sn.')
    .or(z.literal(''))
    .optional(),
  numero_etablissement: z.string().max(50).optional().default(''),
  mentions_legales: z.string().optional().default(''),
});

export type ClinicSettings = z.infer<typeof ClinicSettingsSchema>;
export type ClinicSettingsUpdateInput = z.infer<
  typeof ClinicSettingsUpdateSchema
>;
