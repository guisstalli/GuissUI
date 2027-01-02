import { z } from 'zod';

import type { Role } from '@/lib/authorization';

export type User = {
  id: number;
  email: string;
  role: Role;
  /** Vide pour un compte créé sans identité. */
  profile: { first_name?: string; last_name?: string } | null;
};

export const ChangePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Écrivez votre mot de passe actuel.'),
    new_password: z
      .string()
      .min(1, 'Écrivez le nouveau mot de passe.')
      .min(8, 'Trop court : il faut 8 caractères au moins.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.new_password === d.confirmPassword, {
    message: 'Les deux mots de passe sont différents.',
    path: ['confirmPassword'],
  });

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
