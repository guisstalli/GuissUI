import { User as IconeCompte } from 'lucide-react';

import { Badge } from '@/components/ui/badge/badge';
import { initiales, pastilleDuRole } from '@/lib/apparence-role';
import { getRoleLabel } from '@/lib/authorization';
import { cn } from '@/utils/cn';

import type { User } from '../types/schemas';

import { CarteProfil } from './carte-profil';
import { Deconnexion } from './deconnexion';

export function MonCompte({ user }: { user: User }) {
  const nom = [user.profile?.first_name, user.profile?.last_name]
    .filter(Boolean)
    .join(' ');
  const pastille = pastilleDuRole(user.role);

  return (
    <CarteProfil
      icone={IconeCompte}
      couleur="bg-blue-50 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300"
      titre="Mon compte"
      pied={<Deconnexion />}
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-full font-semibold',
              pastille,
            )}
          >
            {initiales(nom, user.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{nom || user.email}</p>
            <Badge
              variant="outline"
              className={cn('border-transparent', pastille)}
            >
              {getRoleLabel(user.role)}
            </Badge>
          </div>
        </div>
        <dl className="grid gap-x-3 gap-y-1 text-sm sm:grid-cols-[140px_minmax(0,1fr)]">
          <dt className="text-muted-foreground">Adresse e-mail</dt>
          <dd className="break-words">{user.email}</dd>
        </dl>
      </div>
    </CarteProfil>
  );
}
