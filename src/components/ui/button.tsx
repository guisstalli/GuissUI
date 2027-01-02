import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import * as React from 'react';

import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "cible inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg border border-transparent bg-clip-padding text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 aria-[invalid=true]:border-destructive [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        // Retour « Enregistré » (voir SavedButton)
        saved: 'bg-success text-white dark:text-primary-foreground',
        destructive: 'bg-destructive text-destructive-foreground',
        outline:
          'border-border bg-background text-foreground hover:border-border-strong hover:bg-accent aria-expanded:bg-accent',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-surface-subtle aria-expanded:bg-surface-subtle',
        ghost:
          'hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-8 gap-1.5 px-2.5',
        xs: "h-6 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-2.5 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 gap-1.5 px-2.5',
        icon: 'cible-icone size-8',
        'icon-xs': "cible-icone size-6 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'cible-icone size-7',
        'icon-lg': 'cible-icone size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Affiche l'indicateur d'attente ; ne désactive pas le bouton. */
    isLoading?: boolean;
    icon?: React.ReactNode;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'default',
    size = 'default',
    asChild = false,
    isLoading = false,
    icon,
    children,
    ...props
  },
  ref,
) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      ref={ref as React.Ref<HTMLButtonElement>}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {/* Avec asChild, Slot n'accepte qu'un seul enfant. */}
      {asChild ? (
        children
      ) : (
        <>
          {isLoading ? <Spinner size="sm" className="text-current" /> : icon}
          {children}
        </>
      )}
    </Comp>
  );
});
Button.displayName = 'Button';

export { Button, buttonVariants };
