import { redirect } from 'next/navigation';

import { motDePasseActif } from '@/config/keycloak-serveur';
import { paths } from '@/config/paths';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';

export const dynamic = 'force-dynamic';

export default function ForgotPasswordPage() {
  // Le lien « Mot de passe oublié » est alors sur la page du compte unique.
  if (!motDePasseActif) redirect(paths.auth.login.getHref());

  return (
    <AuthShell
      title="Mot de passe oublié"
      subtitle="Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
