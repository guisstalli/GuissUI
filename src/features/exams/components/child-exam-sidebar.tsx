'use client';

import { Check, Download, FileText, Loader2, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import type {
  OrdonnanceListItem,
  TypeOrdonnance,
} from '@/features/exams/api/ordonnances';

import {
  MESSAGE_CONCLUSION_A_VALIDER,
  MESSAGE_ORDONNANCE_SANS_CONCLUSION,
} from '../utils/conclusion-status';

import { ShareRecordDialog } from './share-record-dialog';

interface ChildExamSidebarProps {
  examId: string;
  isComplete: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  setShowFinalizeDialog: (b: boolean) => void;
  handleUncompleteExam: () => void;
  isDownloadingReport: boolean;
  downloadReport: (id: number) => void;
  isDownloadingConclusion: boolean;
  downloadConclusion: (id: number) => void;
  /** PRE-8 : conclusion préparée, non validée : aucun certificat ne sort. */
  conclusionAValider?: boolean;
  canGenerateOrdonnance: boolean;
  medicamentOrdonnance?: OrdonnanceListItem;
  optiqueOrdonnance?: OrdonnanceListItem;
  downloadOrdonnance: (args: {
    ordonnanceId: number;
    typeOrdonnance: TypeOrdonnance;
  }) => void;
  setMedicamentDialogOpen: (b: boolean) => void;
  setOptiqueDialogOpen: (b: boolean) => void;
}

/** Actions de l'examen. Les étapes et le patient sont dans `PanneauEtapes`. */
export function ChildExamSidebar({
  examId,
  isComplete,
  isCompleting,
  isUncompleting,
  setShowFinalizeDialog,
  handleUncompleteExam,
  isDownloadingReport,
  downloadReport,
  isDownloadingConclusion,
  downloadConclusion,
  conclusionAValider = false,
  canGenerateOrdonnance,
  medicamentOrdonnance,
  optiqueOrdonnance,
  downloadOrdonnance,
  setMedicamentDialogOpen,
  setOptiqueDialogOpen,
}: ChildExamSidebarProps) {
  return (
    <section
      aria-label="Actions de l'examen"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="space-y-2">
        {examId !== 'new' &&
          (isComplete ? (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              disabled={isUncompleting}
              onClick={handleUncompleteExam}
            >
              {isUncompleting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <RotateCcw className="mr-2 size-4" />
              )}
              Rouvrir l&apos;examen
            </Button>
          ) : (
            <Button
              size="sm"
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
              disabled={isCompleting || conclusionAValider}
              title={
                conclusionAValider ? MESSAGE_CONCLUSION_A_VALIDER : undefined
              }
              onClick={() => setShowFinalizeDialog(true)}
            >
              {isCompleting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Check className="mr-2 size-4" />
              )}
              Finaliser l&apos;examen
            </Button>
          ))}
      </div>

      {examId !== 'new' && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Dossier PDF
          </p>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isDownloadingReport}
            onClick={() => downloadReport(Number(examId))}
          >
            {isDownloadingReport ? (
              <Loader2
                className="mr-2 size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Download className="mr-2 size-4" aria-hidden="true" />
            )}
            Dossier complet
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isDownloadingConclusion || conclusionAValider}
            title={
              conclusionAValider
                ? 'Disponible après validation par un médecin'
                : undefined
            }
            onClick={() => downloadConclusion(Number(examId))}
          >
            {isDownloadingConclusion ? (
              <Loader2
                className="mr-2 size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <FileText className="mr-2 size-4" aria-hidden="true" />
            )}
            Conclusion PDF
          </Button>
        </div>
      )}

      {examId !== 'new' && (
        <Can permission="records:share">
          <div className="mt-4 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Partage
            </p>
            <ShareRecordDialog examType="enfant" examId={Number(examId)} />
            {/* Meme mecanique de lien, document different : le
                praticien partage souvent la seule conclusion, sans le
                detail des mesures. */}
            {!conclusionAValider && (
              <ShareRecordDialog
                examType="enfant"
                examId={Number(examId)}
                document="conclusion"
              />
            )}
          </div>
        </Can>
      )}

      {examId !== 'new' &&
        (canGenerateOrdonnance ||
          medicamentOrdonnance ||
          optiqueOrdonnance) && (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Ordonnances
            </p>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-foreground">
                Médicamenteuse
              </p>
              {canGenerateOrdonnance && (
                <Button
                  title={
                    conclusionAValider
                      ? MESSAGE_ORDONNANCE_SANS_CONCLUSION
                      : undefined
                  }
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setMedicamentDialogOpen(true)}
                >
                  <FileText className="mr-2 size-4" aria-hidden="true" />
                  {medicamentOrdonnance ? 'Modifier' : 'Rédiger'}
                </Button>
              )}
              {medicamentOrdonnance && (
                <Button
                  title={
                    conclusionAValider
                      ? MESSAGE_ORDONNANCE_SANS_CONCLUSION
                      : undefined
                  }
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() =>
                    downloadOrdonnance({
                      ordonnanceId: medicamentOrdonnance.id,
                      typeOrdonnance: 'MEDICAMENTEUSE',
                    })
                  }
                >
                  <Download className="mr-2 size-3" aria-hidden="true" />
                  Télécharger
                </Button>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-foreground">
                Correction optique
              </p>
              {canGenerateOrdonnance && (
                <Button
                  title={
                    conclusionAValider
                      ? MESSAGE_ORDONNANCE_SANS_CONCLUSION
                      : undefined
                  }
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setOptiqueDialogOpen(true)}
                >
                  <FileText className="mr-2 size-4" aria-hidden="true" />
                  {optiqueOrdonnance ? 'Modifier' : 'Rédiger'}
                </Button>
              )}
              {optiqueOrdonnance && (
                <Button
                  title={
                    conclusionAValider
                      ? MESSAGE_ORDONNANCE_SANS_CONCLUSION
                      : undefined
                  }
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() =>
                    downloadOrdonnance({
                      ordonnanceId: optiqueOrdonnance.id,
                      typeOrdonnance: 'OPTIQUE',
                    })
                  }
                >
                  <Download className="mr-2 size-3" aria-hidden="true" />
                  Télécharger
                </Button>
              )}
            </div>
          </div>
        )}
    </section>
  );
}
