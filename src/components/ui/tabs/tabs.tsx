'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as React from 'react';

import { cn } from '@/lib/utils';

/** `segment` : boutons dans un cadre gris. `ligne` : onglets soulignés. */
type VarianteOnglets = 'segment' | 'ligne';

const VarianteContext = React.createContext<VarianteOnglets>('segment');

/** Cadre et boutons segmentés, communs à TabsList et à Segments. */
export const classeCadreSegments =
  'inline-flex min-h-9 w-fit max-w-full flex-wrap items-center gap-0.5 rounded-[10px] bg-muted p-[3px]';
export const classeSegment =
  "cible inline-flex min-h-[30px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium text-text-secondary transition-colors hover:text-foreground focus-visible:outline-offset-1 disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";
/** Fond de carte, texte plus gras et trait bleu : lisible sans la couleur. */
export const classeSegmentActif =
  'bg-card font-semibold text-foreground shadow-[0_1px_2px_rgba(15,23,42,.1),inset_0_-2px_0_var(--primary)]';

/** Barre et onglets soulignés, communs à TabsList et à OngletsLiens. */
export const classeBarreLigne =
  'flex w-full max-w-full items-center gap-5 overflow-x-auto border-b border-border sm:gap-7';
export const classeOngletLigne =
  "cible relative inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-0.5 text-sm font-medium text-muted-foreground transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-sm after:bg-transparent after:content-[''] hover:text-foreground focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  variant = 'segment',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & {
  variant?: VarianteOnglets;
}) {
  return (
    <VarianteContext.Provider value={variant}>
      <TabsPrimitive.List
        data-slot="tabs-list"
        data-variant={variant}
        className={cn(
          variant === 'ligne' ? classeBarreLigne : classeCadreSegments,
          className,
        )}
        {...props}
      />
    </VarianteContext.Provider>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variante = React.useContext(VarianteContext);
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        variante === 'ligne'
          ? [
              classeOngletLigne,
              'data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:after:bg-primary',
            ]
          : [
              classeSegment,
              'flex-1',
              'data-[state=active]:bg-card data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgba(15,23,42,.1),inset_0_-2px_0_var(--primary)]',
            ],
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
