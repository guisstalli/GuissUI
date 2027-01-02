import { z } from 'zod';

/** Réglages lus par cet écran : le registre en compte bien d'autres. */
const reglageSchema = z.object({ cle: z.string(), valeur: z.unknown() });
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
