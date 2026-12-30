'use client';

import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { Header } from '@/components/layouts/header';
import { AppSidebar } from '@/components/layouts/sidebar';
import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  useDownloadChildReport,
  useDownloadChildConclusion,
} from '@/features/exams/api/child/download-report';
import {
  findOrdonnance,
  useDownloadOrdonnance,
  useExamOrdonnances,
} from '@/features/exams/api/ordonnances';
import { BrouillonBandeau } from '@/features/exams/components/brouillon-bandeau';
import { ChildExamClinicalPanel } from '@/features/exams/components/child-exam-clinical-panel';
import { ChildExamComplementaryPanel } from '@/features/exams/components/child-exam-complementary-panel';
import { ChildExamConclusionPanel } from '@/features/exams/components/child-exam-conclusion-panel';
import { ChildExamDialogs } from '@/features/exams/components/child-exam-dialogs';
import { ChildExamSidebar } from '@/features/exams/components/child-exam-sidebar';
import { ChildExamTechnicalPanel } from '@/features/exams/components/child-exam-technical-panel';
import {
  OrdonnanceFormDialog,
  type PrescriptionData,
} from '@/features/exams/components/ordonnance-form-dialog';
import {
  LARGEUR_PANNEAU_EXAMEN,
  PanneauExamenRepliable,
} from '@/features/exams/components/panneau-examen-repliable';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import type { ConclusionApi } from '@/features/exams/types/api-schemas';
import { type ChildExamFormValues } from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ClinicalSubsection,
  ComplementarySubsection,
  SectionStatus,
  sections,
} from '@/features/exams/types/child-exam-page';
import { conclusionEstAValider } from '@/features/exams/utils/conclusion-status';
import { BanniereAntecedents } from '@/features/patients/components/banniere-antecedents';
import { ActionsSignalementExamen } from '@/features/signalements/components/actions-signalement-examen';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { cn } from '@/lib/utils';

interface ChildExamContentProps {
  examId: string;
  numericExamId: number;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    age: number;
    sex: string;
    medicalRecordNumber: string;
  };
  form: ReturnType<typeof useForm<ChildExamFormValues>>;
  saisie: SaisieExamen;
  activeSection: Section;
  setActiveSection: (s: Section) => void;
  technicalSubsection: TechnicalSubsection;
  setTechnicalSubsection: (s: TechnicalSubsection) => void;
  clinicalSubsection: ClinicalSubsection;
  setClinicalSubsection: (s: ClinicalSubsection) => void;
  complementarySubsection: ComplementarySubsection;
  setComplementarySubsection: (s: ComplementarySubsection) => void;
  showSaveDialog: boolean;
  setShowSaveDialog: (b: boolean) => void;
  sectionStatus: SectionStatus;
  handleSaveTechnical: () => void;
  handleSaveClinical: () => void;
  handleSaveComplementary: () => void;
  handleSaveConclusion: () => void;
  isSaving: boolean;
  clinicalExamId?: number;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
  /** PRE-8 : conclusion préparée par la saisie, en attente d'un médecin. */
  conclusion?: ConclusionApi | null;
  simplifiedClinicalExam: boolean;
  onToggleSimplifiedClinicalExam: (enabled: boolean) => void;
  isComplete: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  showFinalizeDialog: boolean;
  setShowFinalizeDialog: (b: boolean) => void;
  handleFinalizeExam: () => void;
  handleUncompleteExam: () => void;
}

export function ChildExamContent(props: ChildExamContentProps) {
  const {
    examId,
    numericExamId,
    patient,
    form,
    saisie,
    activeSection,
    setActiveSection,
    technicalSubsection,
    setTechnicalSubsection,
    clinicalSubsection,
    setClinicalSubsection,
    complementarySubsection,
    setComplementarySubsection,
    showSaveDialog,
    setShowSaveDialog,
    sectionStatus,
    handleSaveTechnical,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    isSaving,
    clinicalExamId,
    dicteeNonRelue,
    conclusion,
    simplifiedClinicalExam,
    onToggleSimplifiedClinicalExam,
    isComplete,
    isCompleting,
    isUncompleting,
    showFinalizeDialog,
    setShowFinalizeDialog,
    handleFinalizeExam,
    handleUncompleteExam,
  } = props;
  const conclusionAValider = conclusionEstAValider(conclusion);

  const visibleSections = sections.filter(
    (s) =>
      simplifiedClinicalExam ||
      (s.id !== 'complementary' && s.id !== 'conclusion'),
  );
  const completedCount = visibleSections.filter(
    (s) => sectionStatus[s.id],
  ).length;
  const totalCount = visibleSections.length;

  const estEtroit = useIsMobile(LARGEUR_PANNEAU_EXAMEN);

  const { mutate: downloadReport, isPending: isDownloadingReport } =
    useDownloadChildReport();
  const { mutate: downloadConclusion, isPending: isDownloadingConclusion } =
    useDownloadChildConclusion();

  const { data: ordonnancesList } = useExamOrdonnances('child', numericExamId);
  const medicamentOrdonnance = findOrdonnance(
    ordonnancesList,
    'MEDICAMENTEUSE',
  );
  const optiqueOrdonnance = findOrdonnance(ordonnancesList, 'OPTIQUE');
  const { mutate: downloadOrdonnance } = useDownloadOrdonnance();

  const { user: currentUser } = useUser();
  const canGenerateOrdonnance =
    currentUser?.role === 'DOCTEUR' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'SUPERUSER';

  const [medicamentDialogOpen, setMedicamentDialogOpen] = useState(false);
  const [optiqueDialogOpen, setOptiqueDialogOpen] = useState(false);

  const handleSaveSection = () => {
    // Un examen finalisé est en lecture seule : il doit être explicitement
    // rouvert avant toute modification (intégrité du dossier médical).
    if (isComplete) return;
    if (activeSection === 'technical') handleSaveTechnical();
    else if (activeSection === 'clinical') handleSaveClinical();
    else if (activeSection === 'complementary') handleSaveComplementary();
    else if (activeSection === 'conclusion') setShowSaveDialog(true);
  };

  const panneau = (
    <ChildExamSidebar
      examId={examId}
      patient={patient}
      visibleSections={visibleSections}
      completedCount={completedCount}
      totalCount={totalCount}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      sectionStatus={sectionStatus}
      handleSaveSection={handleSaveSection}
      isSaving={isSaving}
      isComplete={isComplete}
      isCompleting={isCompleting}
      isUncompleting={isUncompleting}
      setShowFinalizeDialog={setShowFinalizeDialog}
      handleUncompleteExam={handleUncompleteExam}
      isDownloadingReport={isDownloadingReport}
      downloadReport={downloadReport}
      isDownloadingConclusion={isDownloadingConclusion}
      downloadConclusion={downloadConclusion}
      conclusionAValider={conclusionAValider}
      canGenerateOrdonnance={canGenerateOrdonnance}
      medicamentOrdonnance={medicamentOrdonnance}
      optiqueOrdonnance={optiqueOrdonnance}
      downloadOrdonnance={downloadOrdonnance}
      setMedicamentDialogOpen={setMedicamentDialogOpen}
      setOptiqueDialogOpen={setOptiqueDialogOpen}
    />
  );

  return (
    <>
      <AppSidebar />

      <SidebarInset>
        <Header
          title="Examen Enfant"
          patientName={`${patient.lastName}, ${patient.firstName}`}
          actions={
            <ActionsSignalementExamen
              typeExamen="enfant"
              examenId={numericExamId}
            />
          }
        />
        <DicteeNonRelueNotice champs={dicteeNonRelue} />

        <div className="flex flex-1 overflow-hidden">
          <OrdonnanceFormDialog
            examId={numericExamId}
            examType="child"
            mode="medicamenteuse"
            open={medicamentDialogOpen}
            onClose={() => setMedicamentDialogOpen(false)}
            initialData={
              (medicamentOrdonnance?.prescription_data as PrescriptionData) ??
              null
            }
          />
          <OrdonnanceFormDialog
            examId={numericExamId}
            examType="child"
            mode="optique"
            open={optiqueDialogOpen}
            onClose={() => setOptiqueDialogOpen(false)}
            initialData={
              (optiqueOrdonnance?.prescription_data as PrescriptionData) ?? null
            }
          />

          <ResizablePanelGroup
            direction="horizontal"
            autoSaveId="guiss.exam.child.layout"
            className="flex-1"
          >
            {!estEtroit && (
              <>
                {/* Section Navigation */}
                <ResizablePanel
                  id="nav"
                  order={1}
                  defaultSize={20}
                  minSize={14}
                  maxSize={32}
                  className="min-w-0"
                >
                  {panneau}
                </ResizablePanel>
                <ResizableHandle withHandle />
              </>
            )}

            {/* Main Content */}
            <ResizablePanel
              id="content"
              order={2}
              defaultSize={80}
              minSize={50}
              className="min-w-0"
            >
              <FormProvider {...form}>
                <main className="size-full overflow-y-auto p-4 sm:p-6">
                  {/* Antécédents jamais demandés : visible à chaque ouverture du
                dossier, jamais bloquant. L'équipe projet a retenu qu'on n'arrête
                pas une file de cent personnes sur un champ déclaratif —
                mais un manque que rien ne montre ne se rattrape jamais. */}
                  <div className="mb-4">
                    <BanniereAntecedents patientId={Number(patient.id)} />
                  </div>
                  {/* Écran étroit : sections, puis panneau replié */}
                  {estEtroit && (
                    <>
                      <div className="mb-4 flex flex-wrap rounded-lg border bg-card">
                        {visibleSections.map((section) => (
                          <button
                            key={section.id}
                            type="button"
                            onClick={() => setActiveSection(section.id)}
                            className={cn(
                              'flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium',
                              activeSection === section.id
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                          >
                            <section.icon
                              className="size-4"
                              aria-hidden="true"
                            />
                            {section.title}
                          </button>
                        ))}
                      </div>
                      <PanneauExamenRepliable>{panneau}</PanneauExamenRepliable>
                    </>
                  )}

                  {/* Examen finalisé = lecture seule tant qu'il n'est pas rouvert */}
                  {isComplete && (
                    <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                      <AlertCircle
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <p>
                        Examen finalisé — lecture seule. Utilisez «&nbsp;Rouvrir
                        l&apos;examen&nbsp;»{' '}
                        {estEtroit
                          ? 'dans « Actions de l’examen »'
                          : 'dans la barre latérale'}{' '}
                        pour le modifier.
                      </p>
                    </div>
                  )}

                  {!isComplete && (
                    <BrouillonBandeau
                      date={saisie.brouillonPropose}
                      onReprendre={saisie.reprendreBrouillon}
                      onSupprimer={saisie.supprimerBrouillon}
                    />
                  )}

                  <fieldset disabled={isComplete} className="min-w-0">
                    {/* TECHNIQUE */}
                    {activeSection === 'technical' && (
                      <ChildExamTechnicalPanel
                        examId={examId}
                        technicalSubsection={technicalSubsection}
                        setTechnicalSubsection={setTechnicalSubsection}
                        handleSaveTechnical={handleSaveTechnical}
                        isSaving={isSaving}
                      />
                    )}

                    {/* CLINIQUE */}
                    {activeSection === 'clinical' && (
                      <ChildExamClinicalPanel
                        examId={examId}
                        clinicalSubsection={clinicalSubsection}
                        setClinicalSubsection={setClinicalSubsection}
                        handleSaveClinical={handleSaveClinical}
                        isSaving={isSaving}
                        simplifiedClinicalExam={simplifiedClinicalExam}
                        onToggleSimplifiedClinicalExam={
                          onToggleSimplifiedClinicalExam
                        }
                      />
                    )}

                    {/* COMPLÉMENTAIRES */}
                    {activeSection === 'complementary' && (
                      <ChildExamComplementaryPanel
                        examId={examId}
                        complementarySubsection={complementarySubsection}
                        setComplementarySubsection={setComplementarySubsection}
                        handleSaveComplementary={handleSaveComplementary}
                        isSaving={isSaving}
                        marquerVu={saisie.marquerVu}
                        clinicalExamId={clinicalExamId}
                      />
                    )}

                    {/* CONCLUSION */}
                    {activeSection === 'conclusion' && (
                      <ChildExamConclusionPanel
                        examId={examId}
                        isSaving={isSaving}
                        onRequestSave={() => setShowSaveDialog(true)}
                        conclusion={conclusion}
                      />
                    )}
                  </fieldset>
                </main>
              </FormProvider>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>

      <ChildExamDialogs
        showSaveDialog={showSaveDialog}
        setShowSaveDialog={setShowSaveDialog}
        handleSaveConclusion={handleSaveConclusion}
        showFinalizeDialog={showFinalizeDialog}
        setShowFinalizeDialog={setShowFinalizeDialog}
        handleFinalizeExam={handleFinalizeExam}
        isCompleting={isCompleting}
      />
    </>
  );
}
