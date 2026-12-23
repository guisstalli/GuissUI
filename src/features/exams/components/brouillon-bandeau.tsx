import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface BrouillonBandeauProps {
  /** Date du brouillon retrouvé, ou `null` s'il n'y a rien à proposer. */
  date: Date | null;
  onReprendre: () => void;
  onSupprimer: () => void;
}

/** Propose une saisie non enregistrée retrouvée au retour sur l'examen, sans l'imposer. */
export function BrouillonBandeau({
  date,
  onReprendre,
  onSupprimer,
}: BrouillonBandeauProps) {
  if (!date) return null;
  const quand = date.toLocaleString('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
    >
      <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">
        Une saisie non enregistrée du {quand} a été retrouvée.
      </p>
      <Button type="button" size="sm" variant="outline" onClick={onReprendre}>
        Reprendre cette saisie
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onSupprimer}>
        Supprimer
      </Button>
    </div>
  );
}
