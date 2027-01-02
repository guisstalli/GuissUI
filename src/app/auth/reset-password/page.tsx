import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { motDePasseActif } from '@/config/keycloak-serveur';
import { paths } from '@/config/paths';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const dynamic = 'force-dynamic';

export default function ResetPasswordPage() {
  // Un ancien lien changerait un mot de passe qui ne sert plus à se connecter.
  if (!motDePasseActif) redirect(paths.auth.login.getHref());

  return (
    <AuthShell title="Nouveau mot de passe">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
