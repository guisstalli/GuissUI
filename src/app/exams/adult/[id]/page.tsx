'use client';

import { AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { AppSidebar } from '@/components/layouts/sidebar';
import { Button } from '@/components/ui/button';
import { DicteeReviewProvider } from '@/components/ui/dictation/dictee-review-context';
import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { ConflitsSaisieDialog } from '@/features/exams/components/conflits-saisie-dialog';
import { useAdultExamPage } from '@/features/exams/hooks/use-adult-exam-page';

import { AdultExamContent } from './adult-exam-content';

/**
 * Adult Exam Page - Dynamique avec API
 *
 * WORKFLOW:
 * - Récupère les données depuis l'API
 * - Sections sauvegardées indépendamment
 * - Gestion des fichiers joints
 * - Affichage de l'état de complétion (is_completed)
 */

export default function AdultExamPage() {
  return (
    <DicteeReviewProvider>
      <AdultExamPageInner />
    </DicteeReviewProvider>
  );
}

function AdultExamPageInner() {
  const router = useRouter();
  const {
    activeSection,
    clinicalCompleted,
    clinicalExamId,
    clinicalSubsection,
    examData,
    examId,
    form,
    handleAttachmentUploaded,
    handleSaveSection,
    handleUncompleteExam,
    isComplete,
    isCompleting,
    isErrorExam,
    isLoadingExam,
    isNewExam,
    isSaving,
    isUncompleting,
    mesuresManquantes,
    numericExamId,
    patient,
    saisie,
    sectionStatus,
    setActiveSection,
    setClinicalSubsection,
    setTechnicalSubsection,
    technicalCompleted,
    technicalSubsection,
    terminer,
    totalClinical,
    totalTechnical,
  } = useAdultExamPage();

  if (isLoadingExam && !isNewExam) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (isErrorExam && !isNewExam) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <AlertCircle className="size-12 text-destructive" />
            <p className="text-destructive">
              Erreur lors du chargement de l&apos;examen
            </p>
            <Button variant="outline" onClick={() => router.back()}>
              Retour
            </Button>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // =====================================================================
  // Render
  // =====================================================================

  return (
    <SidebarProvider>
      <AdultExamContent
        examId={examId}
        numericExamId={numericExamId}
        isNewExam={isNewExam}
        patient={patient}
        form={form}
        saisie={saisie}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        technicalSubsection={technicalSubsection}
        setTechnicalSubsection={setTechnicalSubsection}
        clinicalSubsection={clinicalSubsection}
        setClinicalSubsection={setClinicalSubsection}
        sectionStatus={sectionStatus}
        handleSaveSection={handleSaveSection}
        terminer={terminer}
        mesuresManquantes={mesuresManquantes}
        handleUncompleteExam={handleUncompleteExam}
        technicalCompleted={technicalCompleted}
        clinicalCompleted={clinicalCompleted}
        totalTechnical={totalTechnical}
        totalClinical={totalClinical}
        isComplete={isComplete}
        isSaving={isSaving}
        isCompleting={isCompleting}
        isUncompleting={isUncompleting}
        // Attachments
        clinicalExamId={clinicalExamId}
        dicteeNonRelue={examData?.dictee_non_relue}
        examen={examData}
        onUploaded={handleAttachmentUploaded}
      />
      <ConflitsSaisieDialog
        conflits={saisie.conflits}
        onResoudre={saisie.resoudre}
      />
      <GardeNavigationDialog />
    </SidebarProvider>
  );
}
