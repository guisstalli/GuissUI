'use client';

import { Download, FileText, Loader2, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';

import {
  MESSAGE_CONCLUSION_A_VALIDER,
  MESSAGE_ORDONNANCE_SANS_CONCLUSION,
} from '../utils/conclusion-status';

import { ShareRecordDialog } from './share-record-dialog';

interface AdultExamSidebarOrdonnance {
  id: number;
}

interface AdultExamSidebarProps {
  examId: string;
  isComplete: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  setShowSaveDialog: (b: boolean) => void;
  handleUncompleteExam: () => void;
  // PDF reports
  isDownloadingReport: boolean;
  isDownloadingConclusion: boolean;
  downloadReport: (id: number) => void;
  downloadConclusion: (id: number) => void;
  /** PRE-8 : conclusion préparée, non validée : aucun certificat ne sort. */
  conclusionAValider?: boolean;
  // Ordonnances
  canGenerateOrdonnance: boolean;
  medicamentOrdonnance?: AdultExamSidebarOrdonnance | null;
  optiqueOrdonnance?: AdultExamSidebarOrdonnance | null;
  setMedicamentDialogOpen: (b: boolean) => void;
  setOptiqueDialogOpen: (b: boolean) => void;
  downloadOrdonnance: (args: {
    ordonnanceId: number;
    typeOrdonnance: 'MEDICAMENTEUSE' | 'OPTIQUE';
  }) => void;
}

/** Actions de l'examen. Les étapes et le patient sont dans `PanneauEtapes`. */
export function AdultExamSidebar({
  examId,
  isComplete,
  isCompleting,
  isUncompleting,
  setShowSaveDialog,
  handleUncompleteExam,
  isDownloadingReport,
  isDownloadingConclusion,
  downloadReport,
  downloadConclusion,
  conclusionAValider = false,
  canGenerateOrdonnance,
  medicamentOrdonnance,
  optiqueOrdonnance,
  setMedicamentDialogOpen,
  setOptiqueDialogOpen,
  downloadOrdonnance,
}: AdultExamSidebarProps) {
  return (
    <section
      aria-label="Actions de l'examen"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      {/* Finalize / Reopen Button */}
      <div>
        {isComplete ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={handleUncompleteExam}
            disabled={isUncompleting}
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
            className="w-full"
            onClick={() => setShowSaveDialog(true)}
            disabled={isCompleting || conclusionAValider}
            title={
              conclusionAValider ? MESSAGE_CONCLUSION_A_VALIDER : undefined
            }
          >
            {isCompleting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Finaliser l&apos;examen
          </Button>
        )}
        {!isComplete && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Complétez toutes les sections
          </p>
        )}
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
            <ShareRecordDialog examType="adulte" examId={Number(examId)} />
            {/* Meme mecanique de lien, document different : le
                praticien partage souvent la seule conclusion, sans le
                detail des mesures. */}
            {!conclusionAValider && (
              <ShareRecordDialog
                examType="adulte"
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

            {/* Ligne 1 : Ordonnance médicamenteuse */}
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

            {/* Ligne 2 : Ordonnance de correction optique */}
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
