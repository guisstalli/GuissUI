'use client';

import { ChevronDown, type LucideIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface CarteExamenProps {
  titre: string;
  icone: LucideIcon;
  classeIcone: string;
  renseigne: boolean;
  /** Une erreur ne reste jamais cachée dans une carte fermée. */
  enErreur?: boolean;
  lectureSeule?: boolean;
  children: ReactNode;
}

/** Un examen complémentaire, à ouvrir seulement s'il a été fait. */
export function CarteExamen({
  titre,
  icone: Icone,
  classeIcone,
  renseigne,
  enErreur = false,
  lectureSeule = false,
  children,
}: CarteExamenProps) {
  const [ouverte, setOuverte] = useState(false);
  return (
    <Collapsible
      open={ouverte || enErreur}
      onOpenChange={setOuverte}
      className="rounded-xl border border-border bg-card"
    >
      <CollapsibleTrigger className="cible group flex min-h-[52px] w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left transition-colors hover:bg-surface-muted">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg',
            classeIcone,
          )}
        >
          <Icone className="size-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-semibold">{titre}</span>
        {renseigne && <Badge variant="succes">Renseigné</Badge>}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 -rotate-90 text-muted-foreground transition-transform group-data-[state=open]:rotate-0 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <fieldset
          disabled={lectureSeule}
          className="min-w-0 space-y-3 px-4 pb-4 pt-1 sm:pl-[60px]"
        >
          {children}
        </fieldset>
      </CollapsibleContent>
    </Collapsible>
  );
}
