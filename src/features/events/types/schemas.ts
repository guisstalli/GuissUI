import { z } from 'zod';

import { optionalPhoneSchema } from '@/utils/phone';

export const EventStatutSchema = z.enum([
  'planifie',
  'en_cours',
  'termine',
  'annule',
]);
export const EventTypeExamenSchema = z.enum(['adulte', 'enfant', 'les_deux']);

/** Photo servie par l'API (jamais une adresse du stockage privé). */
export const ImageEvenementSchema = z.object({
  id: z.string(),
  url_1600: z.string(),
  url_640: z.string(),
  alt: z.string(),
  credit: z.string(),
  largeur: z.number(),
  hauteur: z.number(),
});

export type ImageEvenement = z.infer<typeof ImageEvenementSchema>;

export const EventPublicSchema = z.object({
  numero_evenement: z.string(),
  titre: z.string(),
  description: z.string(),
  slug: z.string(),
  date_event: z.string(),
  /** NULL = événement d'une seule journée. */
  date_fin: z.string().nullable().optional(),
  heure_debut: z.string(),
  heure_fin: z.string(),
  lieu: z.string(),
  capacite_max: z.number().nullable(),
  places_restantes: z.number().nullable(),
  pour_conducteurs: z.boolean(),
  type_examen: EventTypeExamenSchema,
  statut: EventStatutSchema,
  description_html: z.string().default(''),
  affiche: ImageEvenementSchema.nullable().default(null),
  /** Point de la photo gardé visible au recadrage, de 0 à 100. */
  cadrage_x: z.number().default(50),
  cadrage_y: z.number().default(50),
  ville: z.string().default(''),
  gratuit: z.boolean().default(false),
  publication: z.enum(['brouillon', 'publie']).default('publie'),
  lien_inscription_externe: z.string().default(''),
});

export type EventPublic = z.infer<typeof EventPublicSchema>;

/**
 * Dossier de campagne : ce qu'aucun examen ne porte.
 *
 * Un rapport d'activité institutionnel s'ouvre sur la justification du projet,
 * ses objectifs et sa méthodologie, et se termine par l'équipe. Ces faits ne se
 * déduisent d'aucune donnée clinique : faute de les saisir, le module IA — à qui
 * l'on interdit d'inventer — écrivait un paragraphe générique.
 */
export const MembreEquipeSchema = z.object({
  nom: z.string().min(1, 'Nom requis'),
  role: z.string().default(''),
});

export const EventDossierSchema = z.object({
  projet: z.string().default(''),
  contexte: z.string().default(''),
  objectif_general: z.string().default(''),
  objectifs_specifiques: z.array(z.string()).default([]),
  methodologie: z.string().default(''),
  materiel: z.array(z.string()).default([]),
  partenaires: z.array(z.string()).default([]),
  equipe: z.array(MembreEquipeSchema).default([]),
  population_cible: z.string().default(''),
});

export type EventDossier = z.infer<typeof EventDossierSchema>;
export type MembreEquipe = z.infer<typeof MembreEquipeSchema>;

export const EventStaffSchema = EventPublicSchema.extend({
  id: z.number(),
  created: z.string().optional(),
  // Servis par l'API depuis le début, jamais déclarés ici : la modification
  // d'un événement ne pouvait donc pas pré-remplir son site.
  site_id: z.number().nullable().optional(),
  site_nom: z.string().nullable().optional(),
}).merge(EventDossierSchema.partial());

export type EventStaff = z.infer<typeof EventStaffSchema>;

/** Valeurs acceptées par le serveur — miroir des `TextChoices` du modèle. */
export const TYPE_PERMIS_OPTIONS = [
  { value: 'Leger', label: 'Léger' },
  { value: 'Lourd', label: 'Lourd' },
  { value: 'Autres', label: 'Autres' },
] as const;

export const SERVICE_OPTIONS = [
  { value: 'Public', label: 'Public' },
  { value: 'Prive', label: 'Privé' },
  { value: 'Particulier', label: 'Particulier' },
] as const;

/**
 * Le strict nécessaire demandé au public sur un événement conducteurs.
 *
 * Le dossier conducteur complet exige onze champs (dates de permis, années
 * d'expérience, type de véhicule, niveau d'instruction…). Les demander ici
 * ferait abandonner, et ces informations se vérifient sur pièce le jour J :
 * l'accueil complète le dossier, pré-rempli avec ce qui suit.
 */
export const DriverEssentialsSchema = z.object({
  numero_permis: z.string().min(1, 'Numéro de permis requis'),
  type_permis: z.enum(['Leger', 'Lourd', 'Autres'], {
    message: 'Type de permis requis',
  }),
  service: z.enum(['Public', 'Prive', 'Particulier'], {
    message: 'Service requis',
  }),
  zone_de_residence: z.string().min(1, 'Zone de résidence requise'),
});

export type DriverEssentials = z.infer<typeof DriverEssentialsSchema>;

export const InscriptionPubliqueInputSchema = z.object({
  nom: z.string().min(1, 'Nom requis'),
  prenom: z.string().min(1, 'Prénom requis'),
  phone_number: optionalPhoneSchema,
  date_de_naissance: z.string().min(1, 'Date de naissance requise'),
  sex: z.enum(['H', 'F', 'A'], { message: 'Sexe requis' }),
  /** Renseigné uniquement quand l'événement est `pour_conducteurs`. */
  driver_data: DriverEssentialsSchema.optional(),
});

export type InscriptionPubliqueInput = z.infer<
  typeof InscriptionPubliqueInputSchema
>;

/**
 * Schéma effectif du formulaire, selon la nature de l'événement.
 *
 * `driver_data` est optionnel dans le schéma de base — une inscription
 * ordinaire n'en a pas — mais devient OBLIGATOIRE sur un événement
 * conducteurs. Sans cette bascule, le champ resterait facultatif et
 * l'inscription repartirait sans la moindre donnée conducteur : exactement le
 * défaut qu'on corrige.
 */
export const inscriptionPubliqueSchemaFor = (pourConducteurs: boolean) =>
  pourConducteurs
    ? InscriptionPubliqueInputSchema.extend({
        driver_data: DriverEssentialsSchema,
      })
    : InscriptionPubliqueInputSchema;

export const InscriptionConfirmationSchema = z.object({
  numero_inscription: z.string(),
  nom: z.string(),
  prenom: z.string(),
  phone_number: z.string().nullable(),
  statut: z.string(),
  inscrit_at: z.string(),
});

export type InscriptionConfirmation = z.infer<
  typeof InscriptionConfirmationSchema
>;

export const PaginatedEventsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(EventPublicSchema),
});

export type PaginatedEvents = z.infer<typeof PaginatedEventsSchema>;

/** Champs envoyés à la création et à la modification d'un événement. */
export const ChampsEvenementSchema = z.object({
  titre: z.string().min(1, 'Titre requis'),
  date_event: z.string().min(1, 'Choisissez la date'),
  /** NULL = événement d'une seule journée. */
  date_fin: z.string().nullable().optional(),
  heure_debut: z.string().min(1, 'Heure requise'),
  heure_fin: z.string().min(1, 'Heure requise'),
  lieu: z.string().min(1, 'Lieu requis'),
  type_examen: EventTypeExamenSchema,
  capacite_max: z.number().optional().nullable(),
  description: z.string().optional(),
  pour_conducteurs: z.boolean().optional(),
  // Requis à la création : c'est le site de l'événement que reçoivent les
  // patients qui s'y inscrivent. Un événement sans site produisait des
  // fiches sans lieu — 3 441 dans le dump du 18/09/2026. Le serveur
  // l'accepte encore nul, pour les événements déjà créés.
  site_id: z.number({
    required_error: 'Choisissez le site où se déroule l’événement.',
    invalid_type_error: 'Choisissez le site où se déroule l’événement.',
  }),
  description_html: z.string().optional(),
  affiche_id: z.string().nullable().optional(),
  cadrage_x: z.number().min(0).max(100).optional(),
  cadrage_y: z.number().min(0).max(100).optional(),
  ville: z.string().optional(),
  gratuit: z.boolean().optional(),
  publication: z.enum(['brouillon', 'publie']).optional(),
  lien_inscription_externe: z
    .string()
    .refine((lien) => !lien || /^https:\/\/[^\s/]+\.\S+$/.test(lien), {
      message: 'Le lien doit commencer par https://',
    })
    .optional(),
});

/**
 * Miroir de ScreeningEvent.clean : le serveur refuse une fin avant le début.
 * Le formulaire l'acceptait, et l'erreur revenait sans champ désigné.
 */
export function verifierHoraires(
  data: {
    date_event: string;
    date_fin?: string | null;
    heure_debut: string;
    heure_fin: string;
  },
  ctx: z.RefinementCtx,
): void {
  if (
    data.heure_debut &&
    data.heure_fin &&
    data.heure_fin <= data.heure_debut
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['heure_fin'],
      message: "L'heure de fin doit être après l'heure de début",
    });
  }
  if (data.date_fin && data.date_event && data.date_fin < data.date_event) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['date_fin'],
      message: 'La date de fin ne peut pas précéder la date de début',
    });
  }
}

export const EventCreateInputSchema =
  ChampsEvenementSchema.superRefine(verifierHoraires);

export type EventCreateInput = z.infer<typeof EventCreateInputSchema>;

/**
 * Patient déjà porteur du numéro de téléphone d'une inscription.
 *
 * Chaque ligne de la liste des inscriptions porte `patient_existant` EN PLUS de
 * `patient_id` : `patient_id` désigne le patient déjà rattaché à l'inscription,
 * `patient_existant` celui qui porte déjà ce numéro (unique en base). Sans cette
 * distinction, l'accueil proposait « Créer patient » et l'API répondait 500.
 *
 * NB : forme identique à `features/patients/types/types.ts`. Les imports
 * inter-features sont interdits (règle ESLint) — la duplication est délibérée.
 */
export interface PatientExistant {
  id: number;
  numero_identifiant: string;
  full_name: string;
  date_de_naissance: string;
  age: number;
  sex: 'H' | 'F' | 'A' | null;
  is_adult: boolean;
  examens_count: number;
  has_driver: boolean;
  driver_id: number | null;
  is_deleted: boolean;
}
