import { cn } from '@/lib/utils';
import { initiales, type TypePatient } from '@/utils/fiche-patient';

const COULEURS: Record<TypePatient | 'neutre', string> = {
  adulte: 'bg-adulte-subtle text-adulte',
  enfant: 'bg-enfant-subtle text-enfant',
  conducteur: 'bg-conducteur-subtle text-conducteur',
  neutre: 'bg-surface-muted text-text-secondary',
};

interface InitialesProps {
  nom: string;
  type?: TypePatient | 'neutre';
  className?: string;
}

/** Pastille d'initiales. Décorative : le nom et le type sont écrits à côté. */
export function Initiales({ nom, type = 'neutre', className }: InitialesProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
        COULEURS[type],
        className,
      )}
    >
      {initiales(nom)}
    </span>
  );
}
