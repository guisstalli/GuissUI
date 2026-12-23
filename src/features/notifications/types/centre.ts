import { z } from 'zod';

// =============================================================================
// À APPELER
// =============================================================================

export const RaisonAppelSchema = z.enum([
  'pas_de_whatsapp',
  'refuse',
  'pas_recu',
  'pas_de_contact',
]);

/** Vide : pas encore appelé, ou résultat annulé. */
export const ResultatAppelSchema = z.enum(['', 'prevenu', 'pas_de_reponse']);

export const PersonneAAppelerSchema = z.object({
  id: z.union([z.number(), z.string()]),
  nom: z.string(),
  telephone: z.string(),
  quoi: z.string(),
  quoi_dire: z.string(),
  raison: RaisonAppelSchema,
  raison_libelle: z.string(),
  cree_le: z.string(),
  resultat: ResultatAppelSchema,
});

export const ListeAAppelerSchema = z.object({
  count: z.number(),
  results: z.array(PersonneAAppelerSchema),
});

export type RaisonAppel = z.infer<typeof RaisonAppelSchema>;
export type ResultatAppel = z.infer<typeof ResultatAppelSchema>;
export type PersonneAAppeler = z.infer<typeof PersonneAAppelerSchema>;
export type ListeAAppeler = z.infer<typeof ListeAAppelerSchema>;

// =============================================================================
// ENVOIS
// =============================================================================

export const CanalSchema = z.enum(['whatsapp', 'email', 'application']);

export const StatutEnvoiSchema = z.enum([
  'en_attente',
  'envoye',
  'recu',
  'refuse',
  'echec',
]);

export const EnvoiSchema = z.object({
  id: z.union([z.number(), z.string()]),
  type: z.string(),
  type_libelle: z.string(),
  destinataire_masque: z.string(),
  canal: CanalSchema,
  statut: StatutEnvoiSchema,
  statut_libelle: z.string(),
  cree_le: z.string(),
});

export const EnvoisPaginesSchema = z.object({
  count: z.number(),
  results: z.array(EnvoiSchema),
});

export type Canal = z.infer<typeof CanalSchema>;
export type StatutEnvoi = z.infer<typeof StatutEnvoiSchema>;
export type Envoi = z.infer<typeof EnvoiSchema>;
export type EnvoisPagines = z.infer<typeof EnvoisPaginesSchema>;

export const LIBELLES_CANAL: Record<Canal, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  application: 'Application',
};

export const LIBELLES_STATUT: Record<StatutEnvoi, string> = {
  en_attente: 'En attente',
  envoye: 'Envoyé',
  recu: 'Reçu',
  refuse: 'Refusé',
  echec: 'Échec',
};

/** Types proposés par le filtre. Le libellé d'une ligne vient du serveur. */
export const TYPES_ENVOI: { valeur: string; libelle: string }[] = [
  { valeur: 'rdv_demande', libelle: 'Demande de rendez-vous reçue' },
  { valeur: 'rdv_confirme', libelle: 'Rendez-vous confirmé' },
  { valeur: 'rdv_deplace', libelle: 'Rendez-vous déplacé' },
  { valeur: 'rdv_annule', libelle: 'Rendez-vous annulé' },
  { valeur: 'rdv_rappel_veille', libelle: 'Rappel la veille' },
  { valeur: 'rdv_rappel_2h', libelle: 'Rappel deux heures avant' },
  { valeur: 'inscription_confirmee', libelle: 'Inscription confirmée' },
  { valeur: 'inscription_rappel', libelle: 'Rappel de la journée' },
  { valeur: 'journee_deplacee', libelle: 'Journée déplacée' },
  { valeur: 'journee_annulee', libelle: 'Journée annulée' },
  { valeur: 'equipe_rdv', libelle: 'Équipe : rendez-vous' },
  { valeur: 'equipe_a_appeler', libelle: 'Équipe : personnes à appeler' },
  { valeur: 'equipe_programme', libelle: 'Équipe : programme du jour' },
  { valeur: 'equipe_journee_annulee', libelle: 'Équipe : journée annulée' },
  { valeur: 'equipe_resume_semaine', libelle: 'Équipe : résumé de la semaine' },
];
