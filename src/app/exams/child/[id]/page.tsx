'use client';

import { AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { AppSidebar } from '@/components/layouts/sidebar';
import { Button } from '@/components/ui/button';
import { DicteeReviewProvider } from '@/components/ui/dictation/dictee-review-context';
import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { ConflitsSaisieDialog } from '@/features/exams/components/conflits-saisie-dialog';
import { MesuresNonFaitesDialog } from '@/features/exams/components/mesures-non-faites-dialog';
import { useChildExamPage } from '@/features/exams/hooks/use-child-exam-page';

import { ChildExamContent } from './child-exam-content';

export default function ChildExamPage() {
  return (
    <DicteeReviewProvider>
      <ChildExamPageInner />
    </DicteeReviewProvider>
  );
}

function ChildExamPageInner() {
  const router = useRouter();
  const {
    activeSection,
    clinicalExamId,
    clinicalSubsection,
    complementarySubsection,
    examData,
    examId,
    form,
    handleFinalizeExam,
    handleFinalizeWithMotifs,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    handleSaveTechnical,
    handleToggleSimplifiedClinicalExam,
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
    setComplementarySubsection,
    setMesuresManquantes,
    setShowFinalizeDialog,
    setShowSaveDialog,
    setTechnicalSubsection,
    showFinalizeDialog,
    showSaveDialog,
    simplifiedClinicalExam,
    technicalSubsection,
  } = useChildExamPage();

  if (isLoadingExam && !isNewExam) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="flex items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (isErrorExam && !isNewExam) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="flex flex-col items-center justify-center gap-4">
          <AlertCircle className="size-12 text-destructive" />
          <p className="text-destructive">
            Erreur lors du chargement de l&apos;examen
          </p>
          <Button variant="outline" onClick={() => router.back()}>
            Retour
          </Button>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <ChildExamContent
        examId={examId}
        numericExamId={numericExamId}
        patient={patient}
        form={form}
        saisie={saisie}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        technicalSubsection={technicalSubsection}
        setTechnicalSubsection={setTechnicalSubsection}
        clinicalSubsection={clinicalSubsection}
        setClinicalSubsection={setClinicalSubsection}
        complementarySubsection={complementarySubsection}
        setComplementarySubsection={setComplementarySubsection}
        showSaveDialog={showSaveDialog}
        setShowSaveDialog={setShowSaveDialog}
        sectionStatus={sectionStatus}
        handleSaveTechnical={handleSaveTechnical}
        handleSaveClinical={handleSaveClinical}
        handleSaveComplementary={handleSaveComplementary}
        handleSaveConclusion={handleSaveConclusion}
        isSaving={isSaving}
        clinicalExamId={clinicalExamId}
        dicteeNonRelue={examData?.dictee_non_relue}
        conclusion={examData?.clinical_examen?.conclusion}
        simplifiedClinicalExam={simplifiedClinicalExam}
        onToggleSimplifiedClinicalExam={handleToggleSimplifiedClinicalExam}
        isComplete={isComplete}
        isCompleting={isCompleting}
        isUncompleting={isUncompleting}
        showFinalizeDialog={showFinalizeDialog}
        setShowFinalizeDialog={setShowFinalizeDialog}
        handleFinalizeExam={handleFinalizeExam}
        handleUncompleteExam={handleUncompleteExam}
      />
      <ConflitsSaisieDialog
        conflits={saisie.conflits}
        onResoudre={saisie.resoudre}
      />
      <GardeNavigationDialog />
      {mesuresManquantes && (
        <MesuresNonFaitesDialog
          mesures={mesuresManquantes}
          isPending={isCompleting}
          onConfirm={handleFinalizeWithMotifs}
          onCancel={() => setMesuresManquantes(null)}
        />
      )}
    </SidebarProvider>
  );
}
