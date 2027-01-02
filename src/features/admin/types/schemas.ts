import { isValidPhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

import { normaliserTelephone } from '@/utils/phone';

export const UserListItemSchema = z.object({
  id: z.number(),
  email: z.string(),
  phone_number: z.string().nullable().optional(),
  role: z.enum([
    'ADMIN',
    'STAFF',
    'DOCTEUR',
    'TECHNICIEN',
    'DATA_ENTRY',
    'SUPERUSER',
  ]),
  is_active: z.boolean(),
  is_verified: z.boolean(),
  is_admin: z.boolean(),
  date_joined: z.string(),
  user_profile: z
    .object({
      first_name: z.string(),
      last_name: z.string(),
      title: z.string(),
      avatar: z.string().nullable(),
      numero_ordre: z.string().optional(),
    })
    .nullable(),
});

/**
 * Le téléphone est exigé pour un compte du personnel (maquette v15), alors que
 * l'API le laisse facultatif. Les fiches patient et conducteur n'y touchent pas.
 */
export const CreateUserSchema = z.object({
  title: z.enum(['MR', 'MME', 'MLLE', '']),
  first_name: z.string().trim().min(1, 'Écrivez le prénom.').max(50),
  last_name: z.string().trim().min(1, 'Écrivez le nom.').max(50),
  email: z
    .string()
    .trim()
    .min(1, "Écrivez l'adresse e-mail.")
    .email('Adresse incomplète. Exemple : nom@exemple.sn'),
  phone_number: z
    .string()
    .trim()
    .min(1, 'Écrivez le numéro de téléphone.')
    .refine((v) => !v || isValidPhoneNumber(normaliserTelephone(v)), {
      message: 'Numéro invalide : 9 chiffres, ex. 77 123 45 67, ou +indicatif.',
    }),
  role: z.string().min(1, 'Choisissez le rôle.'),
});

export type UserListItem = z.infer<typeof UserListItemSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
