import { z } from 'zod';

import { optionalPhoneSchema } from '@/utils/phone';
import { champsSitePatient } from '@/utils/site-patient';

// =============================================================================
// ENUMS
// =============================================================================

/** Sexe du patient */
export const SexEnum = z.enum(['H', 'F', 'A']);

/** Labels pour le sexe */
export const SEX_LABELS: Record<z.infer<typeof SexEnum>, string> = {
  H: 'Homme',
  F: 'Femme',
  A: 'Anonyme',
};

/** Antécédents familiaux */
// Cases à cocher (C27, Kamal 11/10) : les catégories saisies jusqu'ici en texte
// libre dans « autre » deviennent des cases (mêmes catégories qu'au tableau de bord).
export const FamilialEnum = z.enum([
  'CECITE',
  'GPAO',
  'AMETROPIE',
  'MYOPIE',
  'CATARACTE',
  'DIABETE',
  'HTA',
  'ASTHME',
  'DREPANOCYTOSE',
  'OTHER',
]);

/** Types d'addiction (conducteurs) */
export const TypeAddictionEnum = z.enum(['TABAGISME', 'ALCOOL', 'AUTRES']);

export const TYPE_ADDICTION_LABELS: Record<
  z.infer<typeof TypeAddictionEnum>,
  string
> = {
  TABAGISME: 'Tabac',
  ALCOOL: 'Alcool',
  AUTRES: 'Autre',
};

export const FAMILIAL_LABELS: Record<z.infer<typeof FamilialEnum>, string> = {
  CECITE: 'Cécité',
  GPAO: 'Glaucome (GPAO)',
  AMETROPIE: 'Amétropie',
  MYOPIE: 'Myopie',
  CATARACTE: 'Cataracte',
  DIABETE: 'Diabète',
  HTA: 'HTA',
  ASTHME: 'Asthme',
  DREPANOCYTOSE: 'Drépanocytose',
  OTHER: 'Autre',
};

// =============================================================================
// PATIENT SCHEMAS
// =============================================================================

/**
 * Schéma pour la liste des patients (format léger)
 * Utilisé dans les réponses paginées
 */
export const PatientListSchema = z.object({
  id: z.number(),
  numero_identifiant: z.string(),
  last_name: z.string(),
  name: z.string(),
  full_name: z.string(),
  date_de_naissance: z.string(), // Format: YYYY-MM-DD
  age: z.number(),
  sex: SexEnum,
  is_adult: z.boolean(),
  // Vrais aussi quand le statut conducteur a été retiré (dossier archivé).
  has_driver: z.boolean().optional(),
  driver_id: z.number().nullable().optional(),
  date_naissance_approximative: z.boolean().optional(),
  phone_number: z.string().nullable().optional(),
  created: z.string().datetime(),
  deleted_at: z.string().nullable().optional(),
});

/**
 * Schéma complet pour un patient (détail)
 */
export const PatientSchema = z.object({
  id: z.number(),
  numero_identifiant: z.string(),
  last_name: z.string().max(100),
  name: z.string().max(100),
  full_name: z.string(),
  date_de_naissance: z.string(), // Format: YYYY-MM-DD
  age: z.number(),
  sex: SexEnum,
  is_adult: z.boolean(),
  has_driver: z.boolean().optional(),
  date_naissance_approximative: z.boolean().optional(),
  phone_number: z.string().max(128).nullable().optional(),
  /** Téléphone du parent ou tuteur : non unique, partagé entre frères et sœurs. */
  guardian_phone_number: z.string().max(128).nullable().optional(),
  site: z.number().nullable().optional(),
  site_libelle: z.string().nullable().optional(),
  examens_count: z
    .object({
      adult: z.number().optional(),
      child: z.number().optional(),
    })
    .optional(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/**
 * Schéma pour créer un patient
 */
export const PatientCreateSchema = z.object({
  last_name: z.string().min(1, 'Le nom est requis').max(100),
  name: z.string().min(1, 'Le prénom est requis').max(100),
  date_de_naissance: z.string().min(1, 'La date de naissance est requise'),
  date_naissance_approximative: z.boolean().optional(),
  sex: SexEnum,
  phone_number: optionalPhoneSchema,
  guardian_phone_number: optionalPhoneSchema,
  ...champsSitePatient,
});

/**
 * Schéma pour mettre à jour un patient (partiel)
 */
export const PatientUpdateSchema = PatientCreateSchema.partial();

// =============================================================================
// ANTECEDENT SCHEMAS
// =============================================================================

/**
 * Schéma pour les antécédents d'un patient
 */
export const AntecedentSchema = z.object({
  id: z.number(),
  patient: z.number(),
  // null = « non renseigné » (C25)
  has_antecedents: z.boolean().nullable().optional(),
  has_antecedents_medico_chirurgicaux: z.boolean().nullable().optional(),
  antecedents_medico_chirurgicaux: z.array(z.string().max(255)).optional(),
  has_pathologie_ophtalmologique: z.boolean().nullable().optional(),
  pathologie_ophtalmologique: z.array(z.string().max(255)).optional(),
  familial: z.array(FamilialEnum).optional(),
  autre_familial_detail: z.string().max(255).nullable().optional(),
  uses_screen: z.boolean().nullable().optional(),
  screen_time_hours_per_day: z.number().int().min(0).nullable().optional(),
  // Addictions (conducteurs)
  addiction: z.boolean().nullable().optional(),
  type_addiction: z.array(TypeAddictionEnum).optional(),
  autre_addiction_detail: z.string().max(255).nullable().optional(),
  tabagisme_detail: z.string().max(50).nullable().optional(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/**
 * Schéma pour créer/modifier des antécédents
 */
export const AntecedentCreateSchema = z.object({
  patient: z.number(),
  // null = « non renseigné » (C25)
  has_antecedents: z.boolean().nullable().optional(),
  has_antecedents_medico_chirurgicaux: z.boolean().nullable().optional(),
  antecedents_medico_chirurgicaux: z.array(z.string().max(255)).optional(),
  has_pathologie_ophtalmologique: z.boolean().nullable().optional(),
  pathologie_ophtalmologique: z.array(z.string().max(255)).optional(),
  familial: z.array(FamilialEnum).optional(),
  autre_familial_detail: z.string().max(255).nullable().optional(),
  uses_screen: z.boolean().nullable().optional(),
  screen_time_hours_per_day: z.number().int().min(0).nullable().optional(),
  // Addictions (conducteurs)
  addiction: z.boolean().nullable().optional(),
  type_addiction: z.array(TypeAddictionEnum).optional(),
  autre_addiction_detail: z.string().max(255).nullable().optional(),
  tabagisme_detail: z.string().max(50).nullable().optional(),
});

// =============================================================================
// PAGINATION SCHEMAS
// =============================================================================

/**
 * Réponse paginée pour la liste des patients (format Django)
 */
export const PaginatedPatientsResponseSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(PatientListSchema),
});

// =============================================================================
// BULK IMPORT SCHEMAS
// =============================================================================

/**
 * Schéma pour une ligne d'import patient
 */
export const PatientImportRowSchema = z.object({
  name: z.string().max(100),
  last_name: z.string().max(100),
  date_de_naissance: z.string(),
  sex: SexEnum,
  phone_number: z.string().max(20).optional(),
});

/**
 * Schéma pour l'import bulk de patients
 */
export const BulkPatientImportSchema = z.object({
  patients: z.array(PatientImportRowSchema).max(100),
});

/**
 * Réponse de création de tâche Celery
 */
export const TaskResponseSchema = z.object({
  task_id: z.string(),
  status: z.string(),
  message: z.string(),
});

/**
 * Statut d'une tâche Celery
 */
export const BulkImportResultSchema = z.object({
  status: z.enum(['completed', 'partial', 'failed']),
  success_count: z.number(),
  error_count: z.number(),
  errors: z.array(z.string()),
  created_ids: z.array(z.number()),
});

export const TaskStatusSchema = z.object({
  task_id: z.string(),
  status: z.string(),
  result: BulkImportResultSchema.nullable().optional(),
  error: z.string().nullable().optional(),
});
