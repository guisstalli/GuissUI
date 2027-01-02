'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button/button';
import { paths } from '@/config/paths';
import { useLogin } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';
import { messageErreurConnexion } from '@/lib/erreurs-connexion';

import { LoginSchema, type LoginInput } from '../types/schemas';

import { ChampAuth } from './champ-auth';
import { ErreurAuth } from './messages-auth';

/** Chemin de CETTE application : `//ailleurs` ouvrirait un autre site. */
const estCheminInterne = (chemin: string): boolean =>
  /^\/(?![/\\])/.test(chemin);

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useLogin({
    onSuccess: (role) =>
      router.push(
        returnTo && estCheminInterne(returnTo)
          ? returnTo
          : accueilDuRole(role).href,
      ),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    const result = await login(data.email, data.password);
    if (result?.error) {
      setServerError(messageErreurConnexion(result.error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <ChampAuth
        id="email"
        type="email"
        libelle="Adresse e-mail"
        autoComplete="username"
        placeholder="nom@exemple.sn"
        erreur={errors.email?.message}
        {...register('email')}
      />

      <ChampAuth
        id="password"
        type={showPassword ? 'text' : 'password'}
        libelle="Mot de passe"
        autoComplete="current-password"
        erreur={errors.password?.message}
        visible={showPassword}
        onBasculer={() => setShowPassword((s) => !s)}
        aside={
          <Link
            href={paths.auth.forgotPassword.getHref()}
            className="text-[13px] text-primary underline transition-colors hover:text-primary-hover dark:text-cyan-400 dark:hover:text-cyan-300"
          >
            Mot de passe oublié ?
          </Link>
        }
        {...register('password')}
      />

      {serverError && <ErreurAuth>{serverError}</ErreurAuth>}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-lg text-sm font-semibold"
      >
        {isSubmitting ? 'Connexion…' : 'Se connecter'}
      </Button>
    </form>
  );
}
