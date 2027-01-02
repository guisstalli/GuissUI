'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button/button';
import { paths } from '@/config/paths';

import { useRequestPasswordReset } from '../api/request-password-reset';
import {
  ForgotPasswordSchema,
  type ForgotPasswordInput,
} from '../types/schemas';

import { ChampAuth } from './champ-auth';
import { ErreurAuth, ReussiteAuth } from './messages-auth';

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const mutation = useRequestPasswordReset();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setServerError(null);
    try {
      await mutation.mutateAsync(data);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Une erreur est survenue.',
      );
    }
  };

  return (
    <div className="space-y-5">
      {mutation.isSuccess ? (
        // Même phrase que le compte existe ou non.
        <ReussiteAuth>
          Si un compte existe pour {mutation.variables.email}, un lien vient
          d&apos;être envoyé. Ouvrez vos e-mails et cliquez sur le lien.
        </ReussiteAuth>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
        >
          <ChampAuth
            id="email"
            type="email"
            libelle="Adresse e-mail"
            autoComplete="username"
            placeholder="nom@exemple.sn"
            erreur={errors.email?.message}
            {...register('email')}
          />

          {serverError && <ErreurAuth>{serverError}</ErreurAuth>}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-lg text-sm font-semibold"
          >
            {isSubmitting ? 'Envoi…' : 'Envoyer le lien'}
          </Button>
        </form>
      )}

      <div className="text-center">
        <Link
          href={paths.auth.login.getHref()}
          className="inline-flex min-h-9 items-center gap-1.5 text-[13px] text-slate-600 underline transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Retour à la connexion
        </Link>
      </div>
    </div>
  );
}
