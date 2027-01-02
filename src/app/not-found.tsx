import { Search } from 'lucide-react';

import { LienAccueil } from '@/components/ui/can/lien-accueil';
import { AuthShell } from '@/features/auth/components/auth-shell';

/**
 * Page 404.
 *
 * Elle ne s'affiche que pour un utilisateur authentifié : le middleware
 * redirige un visiteur anonyme vers la connexion avant que Next ne puisse la
 * rendre. C'est volontaire — répondre 404 à un anonyme révélerait quelles
 * routes existent.
 */
const NotFoundPage = () => (
  <AuthShell
    icone={
      <span
        aria-hidden
        className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
      >
        <Search className="size-[26px]" />
      </span>
    }
    title="Cette page n'existe pas"
    subtitle="Vérifiez l'adresse, ou revenez à l'accueil."
  >
    <LienAccueil
      libelle="Retour à l'accueil"
      className="h-11 w-full rounded-lg text-sm font-semibold"
    />
  </AuthShell>
);

export default NotFoundPage;
