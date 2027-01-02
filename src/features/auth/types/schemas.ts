import { z } from 'zod';

const adresseEmail = z
  .string()
  .trim()
  .min(1, 'Écrivez votre adresse e-mail.')
  .email('Adresse incomplète. Exemple : nom@exemple.sn');

export const LoginSchema = z.object({
  email: adresseEmail,
  password: z.string().min(1, 'Écrivez votre mot de passe.'),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const ForgotPasswordSchema = z.object({
  email: adresseEmail,
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Token manquant'),
    password: z
      .string()
      .min(1, 'Écrivez le nouveau mot de passe.')
      .min(8, 'Trop court : il faut 8 caractères au moins.'),
    confirmPassword: z
      .string()
      .min(1, 'Écrivez le mot de passe une seconde fois.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les deux mots de passe sont différents.',
    path: ['confirmPassword'],
  });

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export const RequestPasswordResetInputSchema = z.object({
  email: z.string().email(),
});

export type RequestPasswordResetInput = z.infer<
  typeof RequestPasswordResetInputSchema
>;

export const ConfirmPasswordResetInputSchema = z.object({
  token: z.string().min(1),
  new_password: z.string().min(8),
});

export type ConfirmPasswordResetInput = z.infer<
  typeof ConfirmPasswordResetInputSchema
>;

export const PasswordResetResponseSchema = z.object({
  detail: z.string(),
});

export type PasswordResetResponse = z.infer<typeof PasswordResetResponseSchema>;
