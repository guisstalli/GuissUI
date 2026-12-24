'use client';

import { ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { useSession } from '@/lib/auth';

import { ChangeEmailForm } from './change-email-form';
import { ChangePasswordForm } from './change-password-form';

interface SecuriteDuCompteProps {
  email: string;
}

export function SecuriteDuCompte({ email }: SecuriteDuCompteProps) {
  const { data: session } = useSession();

  if (session?.compteUrl) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Compte unique</CardTitle>
          <CardDescription>
            Le même compte ouvre l&apos;application et, si vous y êtes autorisé,
            l&apos;administration du site.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <a href={session.compteUrl} target="_blank" rel="noreferrer">
              Gérer mon mot de passe et mon second facteur
              <ExternalLink aria-hidden className="ml-2 size-4" />
            </a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Mot de passe</CardTitle>
          <CardDescription>
            Changez votre mot de passe de connexion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Adresse e-mail</CardTitle>
          <CardDescription>
            Modifiez votre adresse email — un code de vérification sera envoyé
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangeEmailForm currentEmail={email} />
        </CardContent>
      </Card>
    </>
  );
}
