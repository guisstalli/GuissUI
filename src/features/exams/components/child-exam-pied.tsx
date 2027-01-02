'use client';

import { ArrowRight, Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface ChildExamPiedProps {
  /** Examen terminé, ou compte sans le droit d'écrire ce volet. */
  lecture: boolean;
  /** Rien à enregistrer ici (pièces jointes, envoyées aussitôt choisies). */
  sansSaisie?: boolean;
  isSaving: boolean;
  /** « Enregistrer et continuer », ou « … et patient suivant » en fin de parcours. */
  libelle?: string;
  /** Vrai si tout est enregistré, ou s'il n'y avait rien à écrire. */
  onEnregistrer: () => Promise<boolean>;
  onContinuer: () => void;
}

/** Bas d'un écran de mesures de l'enfant : enregistrer, puis passer à la suite. */
export function ChildExamPied({
  lecture,
  sansSaisie = false,
  isSaving,
  libelle = 'Enregistrer et continuer',
  onEnregistrer,
  onContinuer,
}: ChildExamPiedProps) {
  const enregistrer = async () => {
    if (await onEnregistrer()) onContinuer();
  };
  return (
    <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
      {lecture && <Badge variant="neutre">Lecture seule</Badge>}
      {lecture || sansSaisie ? (
        <Button type="button" variant="outline" onClick={onContinuer}>
          Étape suivante
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => void enregistrer()}
        >
          {isSaving && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          {libelle}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
