import { ChevronDown } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

/**
 * Sous cette largeur de fenêtre, le menu de l'application et le panneau de
 * l'examen ne tiennent plus côte à côte avec le formulaire.
 */
export const LARGEUR_PANNEAU_EXAMEN = 1280;

interface PanneauExamenRepliableProps {
  children: ReactNode;
}

/**
 * Panneau de l'examen (finaliser, PDF, partage, ordonnances) sur écran étroit.
 *
 * Déplié dans la page plutôt qu'en tiroir : il ouvre lui-même des fenêtres
 * modales, et deux fenêtres superposées figent la page.
 */
export function PanneauExamenRepliable({
  children,
}: PanneauExamenRepliableProps) {
  const [estOuvert, setEstOuvert] = useState(false);
  const id = useId();

  return (
    <div className="mb-4">
      <Button
        type="button"
        variant="outline"
        className="w-full justify-between"
        aria-expanded={estOuvert}
        aria-controls={id}
        onClick={() => setEstOuvert((ouvert) => !ouvert)}
      >
        Actions de l&apos;examen
        <ChevronDown
          className={cn('size-4', estOuvert && 'rotate-180')}
          aria-hidden="true"
        />
      </Button>
      <div
        id={id}
        hidden={!estOuvert}
        className="mt-2 overflow-hidden rounded-lg border border-border"
      >
        {children}
      </div>
    </div>
  );
}
