import { z } from 'zod';

import {
  ChampsEvenementSchema,
  type ImageEvenement,
  verifierHoraires,
} from './schemas';

/** Photo en cours de saisie : déjà en ligne (`image`) ou à envoyer (`fichier`). */
export type PhotoAffiche = {
  image: ImageEvenement | null;
  fichier: File | null;
  /** Adresse affichable : celle de l'API, ou une adresse locale `blob:`. */
  apercu: string;
  largeur: number;
  hauteur: number;
  alt: string;
  credit: string;
};

export const FormulaireEvenementSchema = ChampsEvenementSchema.omit({
  affiche_id: true,
  description: true,
  publication: true,
})
  .extend({
    photo: z.custom<PhotoAffiche | null>(),
    description_html: z.string(),
    cadrage_x: z.number(),
    cadrage_y: z.number(),
    ville: z.string(),
    gratuit: z.boolean(),
    pour_conducteurs: z.boolean(),
  })
  .superRefine(verifierHoraires);

export type FormulaireEvenement = z.infer<typeof FormulaireEvenementSchema>;
