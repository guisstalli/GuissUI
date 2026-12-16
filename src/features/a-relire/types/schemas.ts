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
  site_id: z.number().nullable().optional(),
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
