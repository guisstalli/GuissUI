'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button, buttonVariants } from '@/components/ui/button/button';
import { paths } from '@/config/paths';
import { cn } from '@/utils/cn';

import { useConfirmPasswordReset } from '../api/confirm-password-reset';
import { ResetPasswordSchema, type ResetPasswordInput } from '../types/schemas';

import { ChampAuth } from './champ-auth';
import { ErreurAuth, ReussiteAuth } from './messages-auth';

const lienCx = cn(
  buttonVariants(),
  'h-11 w-full rounded-lg text-sm font-semibold',
);

/**
 * L'API rend 400 aussi bien pour un lien périmé que pour un mot de passe
 * refusé, et ne les distingue que par la phrase.
 */
const estLienMort = (erreur: unknown): boolean =>
  erreur instanceof Error &&
  /^(lien de réinitialisation invalide|compte introuvable)/i.test(
    erreur.message,
  );

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [showPassword, setShowPassword] = useState(false);
  const { mutateAsync, error, isSuccess } = useConfirmPasswordReset();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: { token, password: '', confirmPassword: '' },
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    try {
      await mutateAsync({ token: data.token, new_password: data.password });
    } catch {
      // Affiché depuis `error`.
    }
  };

  if (!token || estLienMort(error)) {
    return (
      <div className="space-y-4">
        <ErreurAuth>Ce lien ne marche plus. Demandez-en un nouveau.</ErreurAuth>
        <Link href={paths.auth.forgotPassword.getHref()} className={lienCx}>
          Demander un nouveau lien
        </Link>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="space-y-4">
        <ReussiteAuth>Mot de passe changé.</ReussiteAuth>
        <Link href={paths.auth.login.getHref()} className={lienCx}>
          Se connecter
        </Link>
      </div>
    );
  }

  const typeMotDePasse = showPassword ? 'text' : 'password';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <input type="hidden" {...register('token')} />

      <ChampAuth
        id="password"
        type={typeMotDePasse}
        libelle="Nouveau mot de passe (8 caractères au moins)"
        autoComplete="new-password"
        erreur={errors.password?.message}
        visible={showPassword}
        onBasculer={() => setShowPassword((s) => !s)}
        {...register('password')}
      />

      <ChampAuth
        id="confirmPassword"
        type={typeMotDePasse}
        libelle="Le même, une seconde fois"
        autoComplete="new-password"
        erreur={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      {error && (
        <ErreurAuth>{error.message || 'Une erreur est survenue.'}</ErreurAuth>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-lg text-sm font-semibold"
      >
        {isSubmitting ? 'Changement…' : 'Changer le mot de passe'}
      </Button>
    </form>
  );
}
