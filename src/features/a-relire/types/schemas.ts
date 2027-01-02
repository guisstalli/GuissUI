import { z } from 'zod';

/**
 * Les motifs pour lesquels un examen est « à relire » (D21, complétés par
 * PRE-8). Un examen peut en cumuler plusieurs : il n'apparaît qu'une fois dans
 * la liste.
 *
 * - `conclusion_a_valider` : conclusion PRÉPARÉE par l'agent de saisie, qu'aucun
 *   médecin n'a encore validée (l'examen n'est pas conclu) ;
 * - `conclusion_a_viser` : conclusion saisie par un agent AVANT cette règle,
 *   conservée telle quelle (jamais invalidée) mais à faire viser.
 */
export const MOTIFS = [
  'sans_conclusion',
  'signale_qualite',
  'drapeau_rouge',
  'conclusion_a_valider',
  'conclusion_a_viser',
] as const;

export const motifSchema = z.enum(MOTIFS);
export type Motif = z.infer<typeof motifSchema>;

/**
 * Libellés de repli : l'API sert les siens dans `a_relire.libelles` (vue
 * d'ensemble) et on les préfère, mais la liste doit rester lisible quand
 * seule elle a répondu.
 */
export const LIBELLES_MOTIF: Record<Motif, string> = {
  sans_conclusion: 'Mesures faites, sans conclusion médicale',
  signale_qualite: "Signalé au médecin depuis l'écran Qualité",
  drapeau_rouge: "Drapeau rouge qu'aucun médecin n'a ouvert",
  conclusion_a_valider: 'Conclusion préparée, à valider',
  conclusion_a_viser: 'Conclusion saisie avant la règle, à viser',
};

export const motifDepuisParametre = (valeur: string | null): Motif | null => {
  const analyse = motifSchema.safeParse(valeur);
  return analyse.success ? analyse.data : null;
};

export const ligneARelireSchema = z.object({
  type_examen: z.enum(['adulte', 'enfant']),
  examen_id: z.number(),
  numero_examen: z.string().nullable().optional(),
  patient_id: z.number(),
  patient_nom: z.string().nullable().optional(),
  patient_prenom: z.string().nullable().optional(),
  site_id: z.number().nullable().optional(),
  site_nom: z.string().nullable().optional(),
  date: z.string(),
  motifs: z.array(motifSchema),
});
export type LigneARelire = z.infer<typeof ligneARelireSchema>;

export const pageARelireSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(ligneARelireSchema),
});

/** Effectifs agrégés (aucun patient, aucun nom) servis par la vue d'ensemble. */
export const comptesARelireSchema = z.object({
  total: z.number(),
  par_motif: z.record(z.string(), z.number()),
  libelles: z.record(z.string(), z.string()).optional(),
});
export type ComptesARelire = z.infer<typeof comptesARelireSchema>;

/**
 * Listes de relecture du serveur : des examens SANS diagnostic saisi qui
 * remplissent un critère. Les critères sont calculés par l'API, jamais ici.
 */
export const LISTES_RELECTURE = [
  'glaucome_haut_risque',
  'ametropie_forte',
  'reflet_anormal_incomplet',
] as const;

export const listeRelectureSchema = z.enum(LISTES_RELECTURE);
export type ListeRelecture = z.infer<typeof listeRelectureSchema>;

export const LIBELLES_LISTE: Record<ListeRelecture, string> = {
  glaucome_haut_risque: 'Haut risque de glaucome',
  ametropie_forte: 'Amétropie forte',
  reflet_anormal_incomplet: 'Reflet anormal incomplet',
};

const typeExamenSchema = z.enum(['adulte', 'enfant']);

export const relectureSuggereeSchema = z.object({
  type_examen: typeExamenSchema,
  examen_id: z.number(),
  patient_id: z.number(),
  listes: z.array(listeRelectureSchema),
  sans_cycloplegie: z.boolean().optional(),
  manque: z.array(z.string()).optional(),
});
export type RelectureSuggeree = z.infer<typeof relectureSuggereeSchema>;

export const reunionRelectureSchema = z.object({
  total: z.number(),
  examens: z.array(relectureSuggereeSchema),
});
export type ReunionRelecture = z.infer<typeof reunionRelectureSchema>;

/** Une ligne par PERSONNE, évaluée par l'API sur son examen le plus récent. */
export const personneAOrienterSchema = z.object({
  type_examen: typeExamenSchema,
  examen_id: z.number(),
  patient_id: z.number(),
  site: z.string().nullable(),
  date_examen: z.string(),
  acuite_meilleur_oeil: z.number(),
  stade: z.string().nullable(),
  stade_non_renseigne: z.boolean(),
});
export type PersonneAOrienter = z.infer<typeof personneAOrienterSchema>;

export const pageAOrienterSchema = z.object({
  count: z.number(),
  results: z.array(personneAOrienterSchema),
  seuil_dixiemes: z.number(),
});
export type PageAOrienter = z.infer<typeof pageAOrienterSchema>;
