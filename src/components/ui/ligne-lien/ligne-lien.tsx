import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** Liste de `LigneLien`, une par `<li>`, séparées par un filet. */
export function ListeLignes({ className, ...props }: ComponentProps<'ul'>) {
  return (
    <ul
      className={cn(
        'border-t border-border-strong [&>li+li]:border-t [&>li+li]:border-border',
        className,
      )}
      {...props}
    />
  );
}

interface LigneLienProps {
  href: string;
  children: ReactNode;
  /**
   * Nom lu à la place du contenu quand la ligne a beaucoup de colonnes :
   * « Reprendre l'examen de …, en cours ».
   */
  'aria-label'?: string;
  /** Chevron à droite. */
  chevron?: boolean;
  /**
   * Colonnes de la ligne, à donner par taille d'écran :
   * `sm:grid-cols-[76px_minmax(0,1fr)_auto]`. Sans elles, tout s'empile.
   */
  className?: string;
}

/** Ligne de liste entièrement cliquable. Aucun bouton à l'intérieur. */
export function LigneLien({
  href,
  children,
  chevron = false,
  className,
  ...props
}: LigneLienProps) {
  return (
    <Link
      href={href}
      className="group/ligne cible -mx-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-accent focus-visible:-outline-offset-2"
      {...props}
    >
      <span
        className={cn(
          'grid min-w-0 flex-1 items-center gap-x-3 gap-y-1',
          className,
        )}
      >
        {children}
      </span>
      {chevron && (
        <ChevronRight
          className="size-4 shrink-0 text-text-disabled transition-transform group-hover/ligne:translate-x-0.5"
          aria-hidden="true"
        />
      )}
    </Link>
  );
}
