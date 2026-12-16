'use client';

import { Loader2, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConclusionForm } from '@/features/exams/components/forms/conclusion-form';
import { useUser } from '@/lib/auth';

import {
  actionConclusionPourRole,
  LIBELLE_ACTION_CONCLUSION,
} from '../utils/conclusion-status';

import { ConclusionValidationBandeau } from './conclusion-validation-bandeau';

interface AdultExamConclusionPanelProps {
  handleSaveSection: (section: 'conclusion') => void;
  isSaving: boolean;
  /** Dérivé de `patient.has_driver` — conditionne l'aptitude visuelle. */
  isDriver?: boolean;
  /** PRE-8 : conclusion préparée par la saisie, en attente d'un médecin. */
  conclusionAValider?: boolean;
}

export function AdultExamConclusionPanel({
  handleSaveSection,
  isSaving,
  isDriver = false,
  conclusionAValider = false,
}: AdultExamConclusionPanelProps) {
  const { user } = useUser();
  const libelle =
    LIBELLE_ACTION_CONCLUSION[actionConclusionPourRole(user?.role)];
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <ConclusionValidationBandeau aValider={conclusionAValider} />
      <ConclusionForm namePrefix="conclusion" isDriver={isDriver} />
      <div className="mt-6 flex justify-end border-t border-border pt-4">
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
