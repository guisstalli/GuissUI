import { z } from 'zod';

import { optionalPhoneSchema } from '@/utils/phone';

const ChoixSchema = z.object({ code: z.string(), libelle: z.string() });

export const ApplicationSchema = z.object({
  code: z.string(),
  nom: z.string(),
  acces: z.string().nullable(),
  choix: z.array(ChoixSchema),
});

export const FicheCompteSchema = z.object({
  peut_modifier: z.boolean(),
  peut_changer_role_et_email: z.boolean(),
  peut_donner_acces: z.boolean(),
  roles_possibles: z.array(ChoixSchema),
  compte_unique: z.object({
    actif: z.boolean(),
    lie: z.boolean(),
    joignable: z.boolean(),
    second_facteur: z.boolean().nullable(),
  }),
  applications: z.array(ApplicationSchema),
});

export const ModifierCompteSchema = z.object({
  title: z.enum(['MR', 'MME', 'MLLE', '']),
  first_name: z.string().trim().min(1, 'Requis').max(50),
  last_name: z.string().trim().min(1, 'Requis').max(50),
  phone_number: optionalPhoneSchema,
  numero_ordre: z.string().trim().max(50),
  email: z.string().email('Email invalide'),
  role: z.string(),
});

export type ApplicationDuCompte = z.infer<typeof ApplicationSchema>;
export type FicheCompte = z.infer<typeof FicheCompteSchema>;
export type ModifierCompteInput = z.infer<typeof ModifierCompteSchema>;
