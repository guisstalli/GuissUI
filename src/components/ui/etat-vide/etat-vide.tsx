import type { ComponentType, ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface EtatVideProps {
  /** Une phrase : « Aucun inscrit ne correspond. » */
  children: ReactNode;
  icone?: ComponentType<{ className?: string }>;
  /** La suite possible : « Effacer la recherche ». */
  action?: ReactNode;
  className?: string;
}

/**
 * Liste vide. Ne sert jamais à une erreur de chargement : un échec n'est pas
 * une absence de données, il s'affiche avec `Bandeau ton="anormal"`.
 */
export function EtatVide({
  children,
  icone: Icone,
  action,
  className,
}: EtatVideProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-[13px] text-muted-foreground',
        className,
      )}
    >
      {Icone && (
        <Icone className="size-7 text-text-disabled" aria-hidden="true" />
      )}
      <div>{children}</div>
      {action}
    </div>
  );
}
