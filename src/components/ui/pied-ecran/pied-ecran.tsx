import { ArrowRight, Check, CircleAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';

/** Ce que l'enregistrement a donné, écrit à côté du bouton. */
export interface RetourSaisie {
  ton: 'succes' | 'avis' | 'erreur';
  texte: string;
}

export const SAISIE_A_CORRIGER: RetourSaisie = {
  ton: 'erreur',
  texte: 'Corrigez ou complétez ce qui est en rouge.',
};

const TONS = {
  succes: { icone: Check, classe: 'text-success' },
  avis: { icone: TriangleAlert, classe: 'text-warning' },
  erreur: { icone: CircleAlert, classe: 'text-danger' },
} as const;

interface PiedEcranProps {
  /** « Enregistrer et continuer », « Aller à la conclusion »… */
  libelle: string;
  onContinuer: () => void;
  enCours?: boolean;
  disabled?: boolean;
  retour?: RetourSaisie | null;
  /** Bouton secondaire : l'écran ne fait que mener au suivant. */
  secondaire?: boolean;
  /** Le bouton mène à un autre écran. */
  fleche?: boolean;
  /** Bouton placé avant le principal : « Modifier ». */
  autre?: ReactNode;
}

/** Bas d'un écran de saisie : un seul bouton, et ce qu'il vient de faire. */
export function PiedEcran({
  libelle,
  onContinuer,
  enCours = false,
  disabled = false,
  retour,
  secondaire = false,
  fleche = true,
  autre,
}: PiedEcranProps) {
  const ton = retour && TONS[retour.ton];
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-4 py-3.5 sm:px-6">
      <div role="status" className="min-w-0 text-[13px] font-medium">
        {retour && ton && (
          <p className={cn('flex items-center gap-1.5', ton.classe)}>
            <ton.icone className="size-4 shrink-0" aria-hidden="true" />
            {retour.texte}
          </p>
        )}
      </div>
      {autre}
      <Button
        type="button"
        variant={secondaire ? 'outline' : 'default'}
        onClick={onContinuer}
        isLoading={enCours}
        disabled={disabled}
      >
        {libelle}
        {fleche && <ArrowRight className="size-4" aria-hidden="true" />}
      </Button>
    </div>
  );
}
