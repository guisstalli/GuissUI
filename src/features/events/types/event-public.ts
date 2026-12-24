import { z } from 'zod';

// Sans dépendance au téléphone : ce fichier est aussi lu par le serveur Next.js,
// où la bibliothèque de téléphone (faite pour le navigateur) ne se charge pas.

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
