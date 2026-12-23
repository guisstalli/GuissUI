import { Skeleton } from '@/components/ui/skeleton';

type EtatChargementProps = { libelle: string; lignes?: number };

export function EtatChargement({ libelle, lignes = 4 }: EtatChargementProps) {
  return (
    <div role="status" className="space-y-3 p-6">
      <span className="sr-only">{libelle}</span>
      {Array.from({ length: lignes }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
