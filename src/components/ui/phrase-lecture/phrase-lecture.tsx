import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/** Une phrase qui dit ce que montrent les chiffres ou le graphique au-dessus. */
export function PhraseLecture({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      className={cn(
        'max-w-[68ch] text-[13px] leading-5 text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}
