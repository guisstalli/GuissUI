import { z } from 'zod';

export const FormeGalenique = z.enum([
  'COLLYRE',
  'POMMADE',
  'COMPRIMES',
  'INJECTION',
  'GEL',
  'SOLUTION',
  'AUTRE',
]);
export type FormeGalenique = z.infer<typeof FormeGalenique>;

export const FORME_LABELS: Record<FormeGalenique, string> = {
  COLLYRE: 'Collyre',
  POMMADE: 'Pommade ophtalmique',
  COMPRIMES: 'Comprimés',
  INJECTION: 'Injection',
  GEL: 'Gel ophtalmique',
  SOLUTION: 'Solution ophtalmique',
  AUTRE: 'Autre',
};

export const MedicamentAdminSchema = z.object({
  id: z.number(),
  dci: z.string(),
  atc_code: z.string(),
  atc_libelle: z.string(),
  nom_commercial: z.string(),
  forme_galenique: FormeGalenique,
  forme_galenique_label: z.string(),
  dosage_defaut: z.string(),
  posologie_defaut: z.string(),
  duree_defaut_jours: z.number().nullable(),
  actif: z.boolean(),
  created: z.string(),
  modified: z.string(),
});
export type MedicamentAdmin = z.infer<typeof MedicamentAdminSchema>;

export const PaginatedMedicamentsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  limit: z.number(),
  offset: z.number(),
  results: z.array(MedicamentAdminSchema),
});
export type PaginatedMedicaments = z.infer<typeof PaginatedMedicamentsSchema>;

/** Saisie d'un médicament. Le code ATC n'y est pas : l'API garde le sien. */
export const MedicamentInputSchema = z.object({
  dci: z.string().trim().min(1, 'Écrivez le nom du médicament.').max(255),
  nom_commercial: z.string().trim().max(255),
  forme_galenique: z.enum(FormeGalenique.options, {
    errorMap: () => ({ message: 'Choisissez la forme.' }),
  }),
  dosage_defaut: z.string().trim().max(50),
  posologie_defaut: z.string().trim().max(255),
  duree_defaut_jours: z
    .string()
    .trim()
    .refine(
      (jours) =>
        jours === '' ||
        (/^\d+$/.test(jours) && Number(jours) >= 1 && Number(jours) <= 365),
      'Un nombre de jours, de 1 à 365.',
    )
    .transform((jours) => (jours === '' ? null : Number(jours))),
});
export type MedicamentSaisie = z.input<typeof MedicamentInputSchema>;
export type MedicamentInput = z.output<typeof MedicamentInputSchema>;
