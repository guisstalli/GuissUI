'use client';

import { PiedEcran } from '@/components/ui/pied-ecran/pied-ecran';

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
  if (lecture || sansSaisie) {
    return (
      <PiedEcran
        libelle="Étape suivante"
        secondaire
        onContinuer={onContinuer}
      />
    );
  }
  return (
    <PiedEcran
      libelle={libelle}
      enCours={isSaving}
      onContinuer={async () => {
        if (await onEnregistrer()) onContinuer();
      }}
    />
  );
}
