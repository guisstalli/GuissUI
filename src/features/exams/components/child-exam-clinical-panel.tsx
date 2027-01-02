'use client';

import { classeBarreLigne, classeOngletLigne } from '@/components/ui/tabs/tabs';

import { ChildExamPied } from './child-exam-pied';
import { CliniqueEnfantForm } from './forms/clinique-enfant-form';

interface ChildExamClinicalPanelProps {
  lecture: boolean;
  isSaving: boolean;
  handleSaveClinical: () => Promise<boolean>;
  /** Le technicien s'arrête ici : il passe au patient suivant. */
  dernier: boolean;
  onContinuer: () => void;
}

/** Vision binoculaire et fond d'œil : pour l'API, des mesures techniques. */
export function ChildExamClinicalPanel({
  lecture,
  isSaving,
  handleSaveClinical,
  dernier,
  onContinuer,
}: ChildExamClinicalPanelProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold">Examen clinique</h2>
      <nav
        aria-label="Volets de l'examen clinique"
        className={classeBarreLigne}
      >
        <a href="#vision-binoculaire" className={classeOngletLigne}>
          Vision binoculaire
        </a>
        <a href="#fond-oeil" className={classeOngletLigne}>
          Fond d&apos;œil
        </a>
      </nav>
      <fieldset disabled={lecture} className="min-w-0 pt-4">
        <CliniqueEnfantForm />
      </fieldset>
      <ChildExamPied
        lecture={lecture}
        isSaving={isSaving}
        libelle={dernier ? 'Enregistrer et patient suivant' : undefined}
        onEnregistrer={handleSaveClinical}
        onContinuer={onContinuer}
      />
    </div>
  );
}
