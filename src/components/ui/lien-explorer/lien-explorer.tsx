import Link from 'next/link';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/** Petit lien bleu pâle vers le détail : « Voir les examens ». */
export function LienExplorer({
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium leading-4 text-primary hover:underline dark:text-foreground [&_svg]:size-3',
        className,
      )}
      {...props}
    />
  );
}
