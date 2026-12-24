import { Suspense } from 'react';

import { keycloakActif, motDePasseActif } from '@/config/keycloak-serveur';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { ConnexionCompteUnique } from '@/features/auth/components/connexion-compte-unique';
import { LoginForm } from '@/features/auth/components/login-form';

import { PurgeBrouillons } from './purge-brouillons';

// Le mode de connexion se lit à l'exécution : une page figée au build garderait
// celui de la machine qui a construit l'image.
export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <AuthShell title="Bienvenue" subtitle="Connectez-vous à votre espace GUISS">
      <PurgeBrouillons />
      <Suspense>
        {keycloakActif && <ConnexionCompteUnique seule={!motDePasseActif} />}
        {motDePasseActif && <LoginForm />}
      </Suspense>
    </AuthShell>
  );
}
