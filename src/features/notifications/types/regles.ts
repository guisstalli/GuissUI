import { z } from 'zod';

import { CanalSchema } from './centre';

export const PersonneSchema = z.object({ id: z.number(), nom: z.string() });

const ChoixSchema = z.object({ valeur: z.string(), libelle: z.string() });

export const RegleSchema = z.object({
  type: z.string(),
  libelle: z.string(),
  destinataires_libelle: z.string(),
  active: z.boolean(),
  canaux: z.array(CanalSchema),
  canaux_disponibles: z.array(CanalSchema),
  moment: z.string(),
  moments: z.array(ChoixSchema),
  permission: z.string().nullable(),
  permissions_disponibles: z.array(ChoixSchema),
  personnes: z.array(PersonneSchema),
  /** Non vide : la règle ne peut pas être activée, et voici pourquoi. */
  indisponible_raison: z.string(),
});

export const SecoursSchema = z.object({
  essayer_email: z.boolean(),
  liste_appels: z.boolean(),
});

export const GroupeReglesSchema = z.object({
  cle: z.string(),
  titre: z.string(),
  description: z.string(),
  regles: z.array(RegleSchema),
});

export const ReglesNotificationsSchema = z.object({
  groupes: z.array(GroupeReglesSchema),
  secours: SecoursSchema,
});

export type Personne = z.infer<typeof PersonneSchema>;
export type Regle = z.infer<typeof RegleSchema>;
export type Secours = z.infer<typeof SecoursSchema>;
export type GroupeRegles = z.infer<typeof GroupeReglesSchema>;
export type ReglesNotifications = z.infer<typeof ReglesNotificationsSchema>;

/** Ce que l'écran peut changer dans une règle. */
export type ModificationRegle = Partial<
  Pick<Regle, 'active' | 'canaux' | 'moment' | 'permission' | 'personnes'>
>;

export type EnvoiRegles = {
  regles: (Omit<ModificationRegle, 'personnes'> & {
    type: string;
    personnes?: number[];
  })[];
  secours?: Partial<Secours>;
};
