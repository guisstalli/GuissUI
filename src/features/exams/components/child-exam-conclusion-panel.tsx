'use client';

import { Check, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConclusionForm } from '@/features/exams/components/forms/conclusion-form';
import { useUser } from '@/lib/auth';

import {
  actionConclusionPourRole,
  LIBELLE_ACTION_CONCLUSION,
} from '../utils/conclusion-status';

import { ConclusionValidationBandeau } from './conclusion-validation-bandeau';

interface ChildExamConclusionPanelProps {
  examId: string;
  isSaving: boolean;
  onRequestSave: () => void;
  /** PRE-8 : conclusion préparée par la saisie, en attente d'un médecin. */
  conclusionAValider?: boolean;
}

export function ChildExamConclusionPanel({
  examId,
  isSaving,
  onRequestSave,
  conclusionAValider = false,
}: ChildExamConclusionPanelProps) {
  const { user } = useUser();
  const libelle =
    LIBELLE_ACTION_CONCLUSION[actionConclusionPourRole(user?.role)];
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div>
        <h1 className="text-xl font-semibold">Conclusion</h1>
        <p className="text-sm text-muted-foreground">
          Vision, CAT, traitement et diagnostic
        </p>
      </div>
      <ConclusionValidationBandeau aValider={conclusionAValider} />
      <ConclusionForm namePrefix="conclusion" />
      <div className="mt-6 flex justify-end border-t border-border pt-4">
        <Button
          type="button"
          onClick={onRequestSave}
          disabled={isSaving || examId === 'new'}
        >
          {isSaving ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Check className="mr-2 size-4" />
          )}
          {libelle}
        </Button>
      </div>
    </div>
  );
}
