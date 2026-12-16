'use client';

import { Check, Loader2 } from 'lucide-react';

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

interface ChildExamConclusionPanelProps {
  examId: string;
  isSaving: boolean;
  onRequestSave: () => void;
  /** Conclusion de l'examen (PRE-8 : statut, validation). */
  conclusion?: ConclusionApi | null;
}

export function ChildExamConclusionPanel({
  examId,
  isSaving,
  onRequestSave,
  conclusion,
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
      <ConclusionValidationBandeau conclusion={conclusion} />
      <ConclusionForm namePrefix="conclusion" />
      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ValiderConclusionButton
          type="enfant"
          examId={Number(examId)}
          conclusion={conclusion}
        />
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
