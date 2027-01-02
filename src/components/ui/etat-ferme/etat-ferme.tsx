import { DoorClosed } from 'lucide-react';

import { LienAccueil } from '@/components/ui/can/lien-accueil';

/** Le serveur refuse l'écran (403) alors que la personne en a le droit. */
export const estFerme = (erreur: unknown): boolean =>
  (erreur as { status?: number } | null)?.status === 403;

/**
 * Écran que le serveur n'ouvre pas ici. Ni une panne, ni un droit qui manque :
 * rien à réessayer, personne à prévenir.
 */
export function EtatFerme() {
  return (
    <div
      role="status"
      className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 py-8 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-surface-muted text-text-secondary"
      >
        <DoorClosed className="size-5" />
      </span>
      <p className="text-base font-semibold">
        Cet écran n&apos;est pas ouvert ici
      </p>
      <p className="max-w-md text-sm text-muted-foreground">
        Ce n&apos;est ni une panne ni un droit qui vous manque. Vos autres
        écrans marchent comme d&apos;habitude.
      </p>
      <LienAccueil />
    </div>
  );
}
