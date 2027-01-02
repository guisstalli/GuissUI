'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, Lock } from 'lucide-react';
import { useId } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form/form';
import { Input } from '@/components/ui/form/input';
import { useNotifications } from '@/components/ui/notifications';
import { useLogout, useSession } from '@/lib/auth';

import { useChangePassword } from '../api/change-password';
import {
  ChangePasswordSchema,
  type ChangePasswordInput,
} from '../types/schemas';

import { CarteProfil } from './carte-profil';

/** Le temps de lire le message avant de revenir à la connexion. */
const DELAI_LECTURE_MS = 1500;

const CHAMPS = [
  {
    name: 'current_password',
    libelle: 'Mot de passe actuel',
    autoComplete: 'current-password',
  },
  {
    name: 'new_password',
    libelle: 'Nouveau mot de passe (8 caractères au moins)',
    autoComplete: 'new-password',
  },
  {
    name: 'confirmPassword',
    libelle: 'Confirmer le nouveau mot de passe',
    autoComplete: 'new-password',
  },
] as const;

const CARTE = {
  icone: Lock,
  couleur:
    'bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
  titre: 'Changer le mot de passe',
};

/** Compte unique : l'API refuse le changement ici, le formulaire échouerait. */
function MotDePasseDuCompteUnique({ url }: { url: string }) {
  return (
    <CarteProfil {...CARTE}>
      <div className="space-y-4 p-5">
        <p className="text-sm">
          Connexion sécurisée : votre mot de passe et votre code se changent sur
          la page de votre compte.
        </p>
        <Button asChild variant="outline">
          <a href={url} target="_blank" rel="noreferrer">
            Gérer mon mot de passe et mon second facteur
            <ExternalLink aria-hidden className="size-4" />
          </a>
        </Button>
      </div>
    </CarteProfil>
  );
}

function FormulaireMotDePasse() {
  const idFormulaire = useId();
  const { addNotification } = useNotifications();
  const { logoutWithRedirect } = useLogout();

  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(ChangePasswordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirmPassword: '',
    },
  });

  const { mutate, isPending, isSuccess } = useChangePassword({
    onSuccess: () => {
      // Le serveur ferme TOUTES les sessions, celle-ci comprise.
      addNotification({
        type: 'success',
        title: 'Mot de passe changé.',
        message:
          'Toutes vos sessions sont fermées. Reconnectez-vous avec le nouveau.',
      });
      setTimeout(() => void logoutWithRedirect(), DELAI_LECTURE_MS);
    },
  });

  return (
    <CarteProfil
      {...CARTE}
      pied={
        <Button
          type="submit"
          form={idFormulaire}
          disabled={isPending || isSuccess}
          className="ml-auto"
        >
          {isPending ? 'Changement…' : 'Changer le mot de passe'}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id={idFormulaire}
          noValidate
          onSubmit={form.handleSubmit(({ current_password, new_password }) =>
            mutate({ current_password, new_password }),
          )}
          className="space-y-3.5 p-5"
        >
          {CHAMPS.map(({ name, libelle, autoComplete }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{libelle}</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete={autoComplete}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </form>
      </Form>
    </CarteProfil>
  );
}

export function ChangerMotDePasse() {
  const { data: session } = useSession();
  return session?.compteUrl ? (
    <MotDePasseDuCompteUnique url={session.compteUrl} />
  ) : (
    <FormulaireMotDePasse />
  );
}
