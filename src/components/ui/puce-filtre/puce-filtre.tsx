import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface PuceFiltreProps
  extends Omit<ComponentProps<'button'>, 'aria-pressed'> {
  /** Filtre en cours ; absent quand la puce lance une action (« CSV »). */
  actif?: boolean;
}

/** Petit bouton à bascule, pour des filtres qui se cumulent. */
export function PuceFiltre({ actif, className, ...props }: PuceFiltreProps) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      className={cn(
        "cible inline-flex h-[30px] items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4",
        actif && 'border-primary bg-primary-subtle font-semibold',
        className,
      )}
      {...props}
    />
  );
}

interface PuceRetirableProps {
  children: ReactNode;
  /** Ce que fait la croix : « Retirer le filtre Dakar ». */
  libelleRetrait: string;
  onRetirer: () => void;
  className?: string;
}

/** Filtre ou élément choisi, avec une croix pour le retirer. */
export function PuceRetirable({
  children,
  libelleRetrait,
  onRetirer,
  className,
}: PuceRetirableProps) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-md bg-info-subtle py-0.5 pl-2.5 pr-1 text-[13px] font-medium text-info',
        className,
      )}
    >
      {children}
      <button
        type="button"
        aria-label={libelleRetrait}
        onClick={onRetirer}
        className="cible cible-icone inline-flex size-6 items-center justify-center rounded"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </span>
  );
}
