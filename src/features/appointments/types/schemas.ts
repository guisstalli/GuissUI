import { z } from 'zod';

export const RdvStatutSchema = z.enum([
  'en_attente',
  'confirme',
  'present',
  'absent',
  'annule',
]);

export const DisponibilitesSchema = z.object({
  date: z.string(),
  slots: z.array(z.string()),
});

export type Disponibilites = z.infer<typeof DisponibilitesSchema>;

export const SemaineDisponibilitesSchema = z.object({
  debut: z.string(),
  jours: z.array(
    z.object({
      date: z.string(),
      ferme: z.boolean(),
      heures_libres: z.number(),
    }),
  ),
  premiere_libre: z
    .object({ date: z.string(), heure_debut: z.string() })
    .nullable(),
});

export type SemaineDisponibilites = z.infer<typeof SemaineDisponibilitesSchema>;
export type JourDisponible = SemaineDisponibilites['jours'][number];

export const ReservationInputSchema = z.object({
  date: z.string(),
  heure_debut: z.string(),
  patient_nom: z.string().min(1, 'Nom requis'),
  patient_prenom: z.string().min(1, 'Prénom requis'),
  patient_phone: z.string().min(9, 'Téléphone invalide'),
  patient_email: z.string().email().optional().or(z.literal('')),
  motif: z.string().min(1, 'Motif requis'),
  want_reminder: z.boolean(),
});

// `motif` est OBLIGATOIRE : soit un motif proposé, soit le texte saisi
// via « Autre ». Voir `types/motifs.ts`.
//
// Il l'est devenu parce que le modèle WhatsApp de confirmation l'attend comme
// variable, et que Meta rejette tout modèle dont une variable est vide (erreur
// Twilio 21656) : le message n'est alors jamais remis. Un motif facultatif
// revenait donc à ne pas confirmer certains rendez-vous, en silence.
// Le backend le refuse également — cette règle n'est qu'un retour immédiat.
export type ReservationInput = z.infer<typeof ReservationInputSchema>;

/** Qui vient : la partie saisie au clavier de la page de rendez-vous. */
export const IdentiteRdvSchema = z.object({
  prenom: z.string().trim().min(1, 'Il manque le prénom.'),
  nom: z.string().trim().min(1, 'Il manque le nom.'),
  telephone: z
    .string()
    .trim()
    .refine((valeur) => valeur.replace(/\D/g, '').length >= 9, {
      message: 'Il manque un numéro de téléphone à 9 chiffres.',
    }),
  email: z
    .string()
    .trim()
    .email('Vérifiez l’adresse e-mail.')
    .or(z.literal('')),
  /** Accord explicite pour WhatsApp : jamais coché d'avance. */
  rappel: z.boolean(),
});

export type IdentiteRdv = z.infer<typeof IdentiteRdvSchema>;

export const RendezVousSchema = z.object({
  id: z.number(),
  numero_rdv: z.string(),
  date: z.string(),
  heure_debut: z.string(),
  heure_fin: z.string(),
  patient_nom: z.string(),
  patient_prenom: z.string(),
  patient_phone: z.string(),
  patient_email: z.string(),
  motif: z.string(),
  statut: RdvStatutSchema,
  notes_internes: z.string(),
  token_annulation: z.string(),
  reschedule_count: z.number(),
  want_reminder: z.boolean(),
  created: z.string(),
});

export type RendezVous = z.infer<typeof RendezVousSchema>;

/**
 * Réponse des routes publiques. L'API n'y rend JAMAIS le patient : le nom et
 * le téléphone affichés viennent de la saisie.
 */
export const RendezVousConfirmationSchema = z.object({
  numero_rdv: z.string(),
  date: z.string(),
  heure_debut: z.string(),
  heure_fin: z.string(),
  statut: RdvStatutSchema,
  token_annulation: z.string(),
});

export type RendezVousConfirmation = z.infer<
  typeof RendezVousConfirmationSchema
>;

export const PaginatedRdvSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(RendezVousSchema),
});

export type PaginatedRdv = z.infer<typeof PaginatedRdvSchema>;

export const RdvConfigSchema = z.object({
  slot_duration: z.number(),
  heure_debut: z.string(),
  heure_fin: z.string(),
  capacite_par_slot: z.number(),
  buffer_avance_heures: z.number(),
  reschedule_limit: z.number().optional(),
  reschedule_token_ttl_minutes: z.number().optional(),
  buffer_inter_slots: z.number().optional(),
  max_rdv_par_jour: z.number().optional(),
  lundi: z.boolean(),
  mardi: z.boolean(),
  mercredi: z.boolean(),
  jeudi: z.boolean(),
  vendredi: z.boolean(),
  samedi: z.boolean(),
  dimanche: z.boolean(),
});

export type RdvConfig = z.infer<typeof RdvConfigSchema>;

export const ReminderConfigSchema = z.object({
  rappel_j1_actif: z.boolean(),
  rappel_j1_heure: z.string(),
  rappel_h2_actif: z.boolean(),
  canal: z.enum(['in_app', 'email', 'both']),
  message_template: z.string(),
});

export type ReminderConfig = z.infer<typeof ReminderConfigSchema>;

export const JourFermeSchema = z.object({
  id: z.number(),
  date: z.string(),
  motif: z.string().optional(),
});

export type JourFerme = z.infer<typeof JourFermeSchema>;

// Réponse de GET /rendez-vous/statistiques/ : un compteur par statut. Aligné
// sur RdvStatutSchema et sur l'usage dans la page gestion (statsData.en_attente…).
export const RdvStatsSchema = z.object({
  en_attente: z.number(),
  confirme: z.number(),
  present: z.number(),
  absent: z.number(),
  annule: z.number(),
});

export type RdvStats = z.infer<typeof RdvStatsSchema>;
