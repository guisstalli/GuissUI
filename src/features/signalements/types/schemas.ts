import { z } from 'zod';

/** Un examen adulte (conducteurs compris) ou enfant : le vocabulaire du partage. */
export const TYPES_EXAMEN = ['adulte', 'enfant'] as const;
export const typeExamenSchema = z.enum(TYPES_EXAMEN);
export type TypeExamen = z.infer<typeof typeExamenSchema>;

export const LIBELLES_TYPE_EXAMEN: Record<TypeExamen, string> = {
  adulte: 'Examen adulte',
  enfant: 'Examen enfant',
};

/** Profils que « Signaler à… » peut prévenir. Rien n'est présélectionné. */
export const PROFILS = ['medecin', 'saisie', 'technicien', 'accueil'] as const;
export const profilSchema = z.enum(PROFILS);
export type Profil = z.infer<typeof profilSchema>;

export const LIBELLES_PROFIL: Record<Profil, string> = {
  medecin: 'Médecin',
  saisie: 'Agent de saisie',
  technicien: 'Technicien',
  accueil: 'Accueil',
};

export const STATUTS = ['ouvert', 'traite', 'annule'] as const;
export const statutSchema = z.enum(STATUTS);
export type Statut = z.infer<typeof statutSchema>;

export const LIBELLES_STATUT: Record<Statut, string> = {
  ouvert: 'Ouvert',
  traite: 'Traité',
  annule: 'Annulé',
};

/** Longueur maximale du message, la même que côté serveur. */
export const LONGUEUR_MESSAGE = 280;

const personneSchema = z.object({
  id: z.number(),
  nom: z.string(),
});

export const signalementSchema = z.object({
  id: z.number(),
  type_examen: typeExamenSchema,
  examen_id: z.number(),
  constat: z.string(),
  profil_destinataire: z.string(),
  destinataire: personneSchema.nullable(),
  message: z.string(),
  auteur: personneSchema.nullable(),
  statut: statutSchema,
  traite_par: personneSchema.nullable(),
  traite_le: z.string().nullable(),
  created: z.string(),
});
export type Signalement = z.infer<typeof signalementSchema>;

export const pageSignalementsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(signalementSchema),
});

/**
 * Formulaire « Signaler à… ». Le message est exigé à l'écran (la maquette :
 * « écrivez ce qu'il faut regarder ») bien que le serveur l'accepte vide, et
 * il ne doit porter AUCUNE donnée clinique.
 */
export const signalementFormSchema = z.object({
  profil_destinataire: profilSchema,
  message: z
    .string()
    .trim()
    .min(1, "Écrivez ce qu'il faut regarder.")
    .max(LONGUEUR_MESSAGE, `${LONGUEUR_MESSAGE} caractères au plus.`),
});
export type SignalementForm = z.infer<typeof signalementFormSchema>;

/** Saisie libre d'un examen (écran Qualité, où aucune ligne n'en porte un). */
export const examenLibreSchema = z.object({
  type_examen: typeExamenSchema,
  examen_id: z.coerce
    .number({ invalid_type_error: "Indiquez le numéro de l'examen." })
    .int("Indiquez le numéro de l'examen.")
    .min(1, "Indiquez le numéro de l'examen."),
});
