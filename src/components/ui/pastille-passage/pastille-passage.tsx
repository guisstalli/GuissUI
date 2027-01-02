import { cn } from '@/lib/utils';

const ETATS = {
  attente: 'border-foreground bg-card text-foreground',
  courant: 'border-primary bg-primary text-primary-foreground',
  fini: 'border-border-strong bg-card text-muted-foreground',
} as const;

interface PastillePassageProps {
  numero: string;
  /** Apparence seulement : l'état s'écrit en toutes lettres dans la ligne. */
  etat?: keyof typeof ETATS;
  className?: string;
}

/** Numéro de passage du jour. */
export function PastillePassage({
  numero,
  etat = 'attente',
  className,
}: PastillePassageProps) {
  return (
    <span
      className={cn(
        'inline-flex h-7 min-w-16 items-center justify-center rounded-md border-[1.5px] px-2 text-sm font-bold tabular-nums tracking-[.04em]',
        ETATS[etat],
        className,
      )}
    >
      {numero}
    </span>
  );
}
