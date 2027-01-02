import * as React from 'react';

import { cn } from '@/lib/utils';

/** Apparence commune des champs d'une ligne (texte, téléphone, liste). */
export const classeChamp =
  'cible h-9 w-full min-w-0 rounded-lg border border-input bg-card px-2.5 py-1 text-base text-foreground transition-colors placeholder:text-muted-foreground focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive md:text-sm';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    // `children` arrive parfois par un Slot : React refuse un enfant sur <input>.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { children: _children, ...reste } = props;

    return (
      <input
        type={type}
        data-slot="input"
        className={cn(
          classeChamp,
          'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
          className,
        )}
        ref={ref}
        {...reste}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
