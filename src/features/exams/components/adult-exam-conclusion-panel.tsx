'use client';

import { Loader2, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConclusionForm } from '@/features/exams/components/forms/conclusion-form';
import { useUser } from '@/lib/auth';

import type { ConclusionApi } from '../types/api-schemas';
import {
  actionConclusionPourRole,
  LIBELLE_ACTION_CONCLUSION,
} from '../utils/conclusion-status';

import { ConclusionValidationBandeau } from './conclusion-validation-bandeau';
import { ValiderConclusionButton } from './valider-conclusion-button';

interface AdultExamConclusionPanelProps {
  handleSaveSection: (section: 'conclusion') => void;
  isSaving: boolean;
  /** Dérivé de `patient.has_driver` — conditionne l'aptitude visuelle. */
  isDriver?: boolean;
  /** Conclusion de l'examen (PRE-8 : statut, validation). */
  conclusion?: ConclusionApi | null;
  examId?: number;
}

export function AdultExamConclusionPanel({
  handleSaveSection,
  isSaving,
  isDriver = false,
  conclusion,
  examId = 0,
}: AdultExamConclusionPanelProps) {
  const { user } = useUser();
  const libelle =
    LIBELLE_ACTION_CONCLUSION[actionConclusionPourRole(user?.role)];
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <ConclusionValidationBandeau conclusion={conclusion} />
      <ConclusionForm namePrefix="conclusion" isDriver={isDriver} />
      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ValiderConclusionButton
          type="adulte"
          examId={examId}
          conclusion={conclusion}
        />
        <Button
          type="button"
          onClick={() => handleSaveSection('conclusion')}
          disabled={isSaving}
        >
          {isSaving ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <Save className="mr-1.5 size-4" aria-hidden="true" />
          )}
          {libelle}
        </Button>
      </div>
    </div>
  );
}
