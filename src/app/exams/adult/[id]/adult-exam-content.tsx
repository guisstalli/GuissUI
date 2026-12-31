'use client';

import { AlertCircle, ArrowLeft, Car } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { Header } from '@/components/layouts/header';
import { AppSidebar } from '@/components/layouts/sidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  useDownloadAdultReport,
  useDownloadAdultConclusion,
} from '@/features/exams/api/adult/download-report';
import {
  findOrdonnance,
  useDownloadOrdonnance,
  useExamOrdonnances,
} from '@/features/exams/api/ordonnances';
import { AdultExamClinicalPanel } from '@/features/exams/components/adult-exam-clinical-panel';
import { AdultExamConclusionPanel } from '@/features/exams/components/adult-exam-conclusion-panel';
import { AdultExamExperiencePanel } from '@/features/exams/components/adult-exam-experience-panel';
import { AdultExamFinalizeDialog } from '@/features/exams/components/adult-exam-finalize-dialog';
import { AdultExamSidebar } from '@/features/exams/components/adult-exam-sidebar';
import { AdultExamTechnicalPanel } from '@/features/exams/components/adult-exam-technical-panel';
import {
  type AdultExamForm,
  type AdultExamPatient,
  type SectionStatus,
} from '@/features/exams/components/adult-exam-types';
import { BrouillonBandeau } from '@/features/exams/components/brouillon-bandeau';
import { CommentThread } from '@/features/exams/components/comment-thread';
import {
  OrdonnanceFormDialog,
  type PrescriptionData,
} from '@/features/exams/components/ordonnance-form-dialog';
import {
  LARGEUR_PANNEAU_EXAMEN,
  PanneauExamenRepliable,
} from '@/features/exams/components/panneau-examen-repliable';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import {
  type ClinicalSubsection,
  type Section,
  type TechnicalSubsection,
} from '@/features/exams/types/adult-exam';
import { BASE_SECTIONS } from '@/features/exams/types/adult-exam-page';
import type { ConclusionApi } from '@/features/exams/types/api-schemas';
import { conclusionEstAValider } from '@/features/exams/utils/conclusion-status';
import { BanniereAntecedents } from '@/features/patients/components/banniere-antecedents';
import { ActionsSignalementExamen } from '@/features/signalements/components/actions-signalement-examen';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { cn } from '@/lib/utils';

interface AdultExamContentProps {
  examId: string;
  numericExamId: number;
  isNewExam: boolean;
  patient: AdultExamPatient;
  form: AdultExamForm;
  saisie: SaisieExamen;
  activeSection: Section;
  setActiveSection: (s: Section) => void;
  technicalSubsection: TechnicalSubsection;
  setTechnicalSubsection: (s: TechnicalSubsection) => void;
  clinicalSubsection: ClinicalSubsection;
  setClinicalSubsection: (s: ClinicalSubsection) => void;
  showSaveDialog: boolean;
  setShowSaveDialog: (b: boolean) => void;
  sectionStatus: SectionStatus;
  handleSaveSection: (section: Section) => void;
  handleFinalizeExam: () => void;
  handleUncompleteExam: () => void;
  technicalCompleted: number;
  clinicalCompleted: number;
  totalTechnical: number;
  totalClinical: number;
  isComplete: boolean;
  isSaving: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  // Attachments
  clinicalExamId?: number;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
  /** PRE-8 : conclusion préparée par la saisie, en attente d'un médecin. */
  conclusion?: ConclusionApi | null;
  onUploaded?: () => void;
}

export function AdultExamContent(props: AdultExamContentProps) {
  const {
    examId,
    numericExamId,
    isNewExam,
    patient,
    form,
    saisie,
    activeSection,
    setActiveSection,
    technicalSubsection,
    setTechnicalSubsection,
    clinicalSubsection,
    setClinicalSubsection,
    showSaveDialog,
    setShowSaveDialog,
    sectionStatus,
    handleSaveSection,
    handleFinalizeExam,
    handleUncompleteExam,
    technicalCompleted,
    clinicalCompleted,
    totalTechnical,
    totalClinical,
    isComplete,
    isSaving,
    isCompleting,
    isUncompleting,
    clinicalExamId,
    dicteeNonRelue,
    conclusion,
    onUploaded,
  } = props;
  const conclusionAValider = conclusionEstAValider(conclusion);

  const { mutate: downloadReport, isPending: isDownloadingReport } =
    useDownloadAdultReport();
  const { mutate: downloadConclusion, isPending: isDownloadingConclusion } =
    useDownloadAdultConclusion();

  const { data: ordonnancesList } = useExamOrdonnances('adult', numericExamId);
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

  const estEtroit = useIsMobile(LARGEUR_PANNEAU_EXAMEN);

  const sections = [
    ...BASE_SECTIONS,
    ...(patient.hasDriver
      ? [{ id: 'experience' as const, title: 'Expérience conduite', icon: Car }]
      : []),
  ];

  const panneau = (
    <AdultExamSidebar
      examId={examId}
      patient={patient}
      sections={sections}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      sectionStatus={sectionStatus}
      technicalCompleted={technicalCompleted}
      clinicalCompleted={clinicalCompleted}
      totalTechnical={totalTechnical}
      totalClinical={totalClinical}
      isComplete={isComplete}
      isCompleting={isCompleting}
      isUncompleting={isUncompleting}
      setShowSaveDialog={setShowSaveDialog}
      handleUncompleteExam={handleUncompleteExam}
      isDownloadingReport={isDownloadingReport}
      isDownloadingConclusion={isDownloadingConclusion}
      downloadReport={downloadReport}
      downloadConclusion={downloadConclusion}
      conclusionAValider={conclusionAValider}
      canGenerateOrdonnance={canGenerateOrdonnance}
      medicamentOrdonnance={medicamentOrdonnance}
      optiqueOrdonnance={optiqueOrdonnance}
      setMedicamentDialogOpen={setMedicamentDialogOpen}
      setOptiqueDialogOpen={setOptiqueDialogOpen}
      downloadOrdonnance={downloadOrdonnance}
    />
  );

  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <Header
          title="Examen Adulte"
          patientName={`${patient.lastName}, ${patient.firstName}`}
          actions={
            <ActionsSignalementExamen
              typeExamen="adulte"
              examenId={numericExamId}
            />
          }
        />
        <DicteeNonRelueNotice champs={dicteeNonRelue} />

        <div className="flex flex-1 overflow-hidden">
          <OrdonnanceFormDialog
            examId={numericExamId}
            examType="adult"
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
            examType="adult"
            mode="optique"
            open={optiqueDialogOpen}
            onClose={() => setOptiqueDialogOpen(false)}
            initialData={
              (optiqueOrdonnance?.prescription_data as PrescriptionData) ?? null
            }
          />

          <ResizablePanelGroup
            direction="horizontal"
            autoSaveId="guiss.exam.adult.layout"
            className="flex-1"
          >
            {!estEtroit && (
              <>
                {/* Left: Section Navigation */}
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

            {/* Right: Active Section Content */}
            <ResizablePanel
              id="content"
              order={2}
              defaultSize={80}
              minSize={50}
              className="min-w-0"
            >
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
                      {sections.map((section) => (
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
                          <section.icon className="size-4" aria-hidden="true" />
                          {section.title}
                        </button>
                      ))}
                    </div>
                    <PanneauExamenRepliable>{panneau}</PanneauExamenRepliable>
                  </>
                )}

                {/* Back Link */}
                <div className="mb-4">
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={
                        patient.hasDriver && patient.driverId
                          ? `/conducteurs/${patient.driverId}`
                          : `/patients/${patient.id}`
                      }
                    >
                      <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
                      {patient.hasDriver
                        ? 'Retour au conducteur'
                        : 'Retour au patient'}
                    </Link>
                  </Button>
                </div>

                {/* Exam Header */}
                <div className="mb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-xl font-semibold text-foreground">
                        Examen Adulte
                      </h1>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {isNewExam ? 'Nouvel examen' : `Examen ID: ${examId}`}
                      </p>
                    </div>
                    <Badge variant={isComplete ? 'default' : 'secondary'}>
                      {isComplete ? 'Complet' : 'En cours'}
                    </Badge>
                  </div>
                </div>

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
                  <FormProvider {...form}>
                    {/* Technical Exam Section */}
                    {activeSection === 'technical' && (
                      <AdultExamTechnicalPanel
                        examId={examId}
                        technicalSubsection={technicalSubsection}
                        setTechnicalSubsection={setTechnicalSubsection}
                        sectionStatus={sectionStatus}
                        handleSaveSection={handleSaveSection}
                        isSaving={isSaving}
                      />
                    )}

                    {/* Clinical Exam Section */}
                    {activeSection === 'clinical' && (
                      <AdultExamClinicalPanel
                        clinicalSubsection={clinicalSubsection}
                        setClinicalSubsection={setClinicalSubsection}
                        sectionStatus={sectionStatus}
                        handleSaveSection={handleSaveSection}
                        isSaving={isSaving}
                        marquerVu={saisie.marquerVu}
                        clinicalExamId={clinicalExamId}
                        onUploaded={onUploaded}
                      />
                    )}

                    {/* Conclusion Section */}
                    {activeSection === 'conclusion' && (
                      <AdultExamConclusionPanel
                        handleSaveSection={handleSaveSection}
                        isSaving={isSaving}
                        isDriver={patient.hasDriver}
                        conclusion={conclusion}
                        examId={numericExamId}
                      />
                    )}
                  </FormProvider>

                  {/* Driver Experience Section — outside FormProvider, standalone form */}
                  {activeSection === 'experience' && patient.hasDriver && (
                    <AdultExamExperiencePanel numericExamId={numericExamId} />
                  )}

                  {/* Fil de commentaires — hors formulaire, et seulement sur un
                      examen déjà enregistré : un examen non créé n'a pas encore
                      d'identifiant auquel rattacher une observation. */}
                  {!isNewExam && (
                    <div className="mt-8 border-t border-border pt-6">
                      <CommentThread
                        examenType="adult"
                        examenId={numericExamId}
                      />
                    </div>
                  )}
                </fieldset>
              </main>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>

      {/* Finalize Confirmation Dialog */}
      <AdultExamFinalizeDialog
        open={showSaveDialog}
        onOpenChange={setShowSaveDialog}
        handleFinalizeExam={handleFinalizeExam}
        isCompleting={isCompleting}
      />
    </>
  );
}
