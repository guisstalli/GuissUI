import { z } from 'zod';

import { optionalPhoneSchema } from '@/utils/phone';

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

export const PaginatedUsersSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(UserListItemSchema),
});

/**
 * Rôles réellement créables via l'API.
 *
 * Le backend (`user_create_by_admin`) refuse tout autre rôle. SUPERUSER en est exclu
 * pour empêcher une escalade de privilèges depuis l'interface — il se crée en
 * ligne de commande. DATA_ENTRY et les rôles médicaux sont
 * réservés au superutilisateur : le serveur le vérifie.
 */
export const CREATABLE_ROLES = [
  'STAFF',
  'DOCTEUR',
  'TECHNICIEN',
  'DATA_ENTRY',
  'ADMIN',
] as const;

export const CreateUserSchema = z.object({
  email: z.string().email('Email invalide'),
  phone_number: optionalPhoneSchema,
  role: z.enum(CREATABLE_ROLES, {
    errorMap: () => ({ message: 'Rôle requis' }),
  }),
  first_name: z.string().min(1, 'Requis'),
  last_name: z.string().min(1, 'Requis'),
  title: z.enum(['MR', 'MME', 'MLLE', '']).optional(),
});

export const AuditLogSchema = z.object({
  event: z.string(),
  ip_address: z.string().nullable(),
  metadata: z.record(z.unknown()),
  created_at: z.string(),
});

export type UserListItem = z.infer<typeof UserListItemSchema>;
export type PaginatedUsers = z.infer<typeof PaginatedUsersSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type AuditLog = z.infer<typeof AuditLogSchema>;
