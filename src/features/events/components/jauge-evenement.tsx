import { cn } from '@/lib/utils';

interface JaugeEvenementProps {
  libelle: string;
  valeur: number;
  total: number;
  /** Après les nombres : « plein ». */
  precision?: string;
  ton?: 'inscrits' | 'presents';
  className?: string;
}

/** « Inscrits · 12 sur 50 », avec sa barre. Les nombres sont toujours écrits. */
export function JaugeEvenement({
  libelle,
  valeur,
  total,
  precision,
  ton = 'inscrits',
  className,
}: JaugeEvenementProps) {
  const part = total > 0 ? Math.min(100, (valeur / total) * 100) : 0;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <p className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-muted-foreground">{libelle}</span>
        <strong className="font-semibold tabular-nums">
          {valeur} sur {total}
          {precision && ` · ${precision}`}
        </strong>
      </p>
      <div
        aria-hidden="true"
        className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className={cn(
            'h-full rounded-full',
            ton === 'presents' ? 'bg-success' : 'bg-primary',
          )}
          style={{ width: `${part}%` }}
        />
      </div>
    </div>
  );
}
