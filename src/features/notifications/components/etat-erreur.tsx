import { TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';

type EtatErreurProps = {
  message: string;
  onReessayer: () => void;
  enCours?: boolean;
};

/** Un échec de lecture se dit. Il ne s'affiche jamais comme une liste vide. */
export function EtatErreur({ message, onReessayer, enCours }: EtatErreurProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 px-6 py-10 text-center"
    >
      <TriangleAlert className="size-6 text-danger" aria-hidden="true" />
      <p className="text-sm text-foreground">{message}</p>
      <Button
        variant="outline"
        className="h-10"
        onClick={onReessayer}
        disabled={enCours}
      >
        {enCours ? 'Nouvel essai…' : 'Réessayer'}
      </Button>
    </div>
  );
}
