import type { LucideIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

interface CarteProfilProps {
  icone: LucideIcon;
  /** Fond et encre de la pastille d'icône. */
  couleur: string;
  titre: string;
  sousTitre?: string;
  pied?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Carte de « Mon profil » : en-tête à icône, contenu, pied grisé. */
export function CarteProfil({
  icone: Icone,
  couleur,
  titre,
  sousTitre,
  pied,
  className,
  children,
}: CarteProfilProps) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className={cn(
        'overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm',
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            couleur,
          )}
        >
          <Icone className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="text-base font-semibold">
            {titre}
          </h2>
          {sousTitre && (
            <p className="text-[13px] text-muted-foreground">{sousTitre}</p>
          )}
        </div>
      </div>
      {children}
      {pied && (
        <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          {pied}
        </div>
      )}
    </section>
  );
}
