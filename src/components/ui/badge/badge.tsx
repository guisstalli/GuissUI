import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

// Un mot à filet, pas une pastille. La couleur est un état clinique ; les trois
// publics (Adulte bleu, Enfant vert, Conducteur prune) sont des mots à filet.
const badgeVariants = cva(
  'aria-invalid:border-destructive inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-sm border px-1.5 text-xs font-semibold leading-[18px] transition-colors focus-visible:ring-2 focus-visible:ring-ring [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'border-border-strong bg-transparent text-muted-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-danger-subtle text-danger',
        danger: 'border-transparent bg-danger-subtle text-danger',
        success: 'border-transparent bg-success-subtle text-success',
        warning: 'border-transparent bg-warning-subtle text-warning',
        info: 'border-transparent bg-info-subtle text-info',
        outline:
          'border-border-strong text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        adulte: 'border-serie-adulte/40 bg-transparent text-serie-adulte',
        enfant: 'border-serie-enfant/40 bg-transparent text-serie-enfant-texte',
        conducteur:
          'border-serie-conducteur/40 bg-transparent text-serie-conducteur',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span';

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
