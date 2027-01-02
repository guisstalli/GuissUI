import { z } from 'zod';

/** Un réglage du registre, tel que l'API le décrit (`GET /reglages/`). */
const reglageSchema = z.object({
  cle: z.string(),
  valeur: z.unknown(),
  defaut: z.unknown(),
  libelle: z.string().default(''),
  aide: z.string().default(''),
  type: z.enum(['entier', 'decimal', 'booleen', 'texte']).catch('texte'),
  minimum: z.number().nullable().default(null),
  maximum: z.number().nullable().default(null),
  nullable: z.boolean().default(false),
  unite: z.string().default(''),
  /** Valeurs admises ; vide si libre. */
  choix: z.array(z.string()).default([]),
});
export type Reglage = z.infer<typeof reglageSchema>;
const secretSchema = z.object({ cle: z.string(), configure: z.boolean() });

export const reglagesSchema = z.object({
  metier: z.array(reglageSchema),
  secrets: z.array(secretSchema),
});
export type Reglages = z.infer<typeof reglagesSchema>;

export const USAGES = ['chat', 'rapport', 'planifie'] as const;
export type Usage = (typeof USAGES)[number];

/** Modèle d'un usage. Vide partout : celui de l'environnement du serveur. */
export type ProfilModele = {
  fournisseur: string;
  modele: string;
  niveau: string;
};
