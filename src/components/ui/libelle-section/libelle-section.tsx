import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/** Petit titre gris en capitales au-dessus d'un groupe (« VOLUME D'EXAMENS »). */
export function LibelleSection({
  className,
  children,
  ...props
}: ComponentProps<'h2'>) {
  return (
    <h2
      className={cn(
        'text-[11px] font-semibold uppercase leading-4 tracking-[.06em] text-muted-foreground',
        className,
      )}
      {...props}
    >
      {children}
    </h2>
  );
}
