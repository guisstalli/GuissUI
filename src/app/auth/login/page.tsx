import { Suspense } from 'react';

import { AuthShell } from '@/features/auth/components/auth-shell';
import { LoginForm } from '@/features/auth/components/login-form';

import { PurgeBrouillons } from './purge-brouillons';

export default function LoginPage() {
  return (
    <AuthShell title="Bienvenue" subtitle="Connectez-vous à votre espace GUISS">
      <PurgeBrouillons />
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
