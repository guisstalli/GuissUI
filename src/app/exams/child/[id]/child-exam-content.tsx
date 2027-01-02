'use client';

import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { Header } from '@/components/layouts/header';
import { AppSidebar } from '@/components/layouts/sidebar';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import {
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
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
  PanneauEtapes,
} from '@/features/exams/components/panneau-etapes';
import { useDroitsSaisie } from '@/features/exams/hooks/use-droits-saisie';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import type { ExamenChildDetailApi } from '@/features/exams/types/api-schemas';
import { type ChildExamFormValues } from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ClinicalSubsection,
  ComplementarySubsection,
} from '@/features/exams/types/child-exam-page';
import { conclusionEstAValider } from '@/features/exams/utils/conclusion-status';
import {
  avancementEnfant,
  etapeOuverte,
  etapesExamen,
  type IdEtape,
} from '@/features/exams/utils/etapes-examen';
import { useAntecedent } from '@/features/patients/api/antecedent';
import { MedicalHistoryForm } from '@/features/patients/components/medical-history-form';
import { antecedentsDemandes } from '@/features/patients/utils/antecedents-demandes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { GarderMonte } from '../../_garder-monte';

interface ChildExamContentProps {
  examId: string;
  numericExamId: number;
  examen: ExamenChildDetailApi | undefined;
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
  handleSaveTechnical: () => void;
  handleSaveClinical: () => void;
  handleSaveComplementary: () => void;
  handleSaveConclusion: () => void;
  isSaving: boolean;
  clinicalExamId?: number;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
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
    examen,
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
    handleSaveTechnical,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    isSaving,
    clinicalExamId,
    dicteeNonRelue,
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
  const router = useRouter();
  // PRE-8 : conclusion préparée par la saisie, en attente d'un médecin.
  const conclusion = examen?.clinical_examen?.conclusion;
  const conclusionAValider = conclusionEstAValider(conclusion);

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

  // Étapes, selon les droits donnés par le serveur et ce qui est enregistré.
  const { droits, connus, enErreur, refetch } = useDroitsSaisie();
  const patientId = Number(patient.id);
  const { data: antecedents } = useAntecedent({
    patientId,
    enabled: droits.patient,
  });
  const etapesPour = (ouverte?: IdEtape) =>
    etapesExamen({
      enfant: true,
      termine: isComplete,
      droits,
      active: ouverte,
      avancement: {
        ...(examen && avancementEnfant(examen)),
        antecedents: antecedentsDemandes(antecedents) ? 'fait' : 'vide',
      },
      sans: simplifiedClinicalExam ? [] : ['complementary', 'conclusion'],
    });
  const active = etapeOuverte(etapesPour(), activeSection);
  const etapes = etapesPour(active);
  const etape = etapes.find(({ id }) => id === active);
  const lectureSeule = isComplete || (etape?.lectureSeule ?? true);

  const panneau = (
    <PanneauEtapes
      patient={{
        nom: `${patient.firstName} ${patient.lastName}`,
        age: patient.age,
        sexe: examen?.patient.sex ?? '',
        enfant: true,
        conducteur: false,
      }}
      dateExamen={examen?.created}
      site={examen?.site?.libelle}
      termine={isComplete}
      etapes={etapes}
      active={active}
      onOuvrir={(id) => setActiveSection(id as Section)}
      retour={{ href: `/patients/${patient.id}`, texte: 'Retour au patient' }}
      etroit={estEtroit}
    />
  );

  const actions = (
    <ChildExamSidebar
      examId={examId}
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
  // Sans volet allégé, l'examen n'a pas d'étape Conclusion : ses actions
  // restent sous la clinique.
  const montrerActions =
    !etape?.reservee &&
    active === (simplifiedClinicalExam ? 'conclusion' : 'clinical') &&
    (droits.conclusion || droits.clinique);

  return (
    <>
      <AppSidebar />

      <SidebarInset>
        <Header
          title="Examen Enfant"
          soleil
          patientName={`${patient.lastName}, ${patient.firstName}`}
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

          {connus && !estEtroit && panneau}

          <FormProvider {...form}>
            <main className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {!connus &&
                (enErreur ? (
                  <EtatErreurDroits onReessayer={refetch} />
                ) : (
                  <EtatVerificationDroits />
                ))}

              {connus && (
                <>
                  {estEtroit && panneau}

                  {/* Examen finalisé = lecture seule tant qu'il n'est pas rouvert */}
                  {isComplete && (
                    <Bandeau icone={Lock}>
                      Examen terminé, en lecture seule.
                      {droits.conclusion &&
                        ` Pour le modifier, rouvrez-le depuis l’étape ${simplifiedClinicalExam ? 'Conclusion' : 'Clinique'}.`}
                    </Bandeau>
                  )}

                  {!isComplete && (
                    <BrouillonBandeau
                      date={saisie.brouillonPropose}
                      onReprendre={saisie.reprendreBrouillon}
                      onSupprimer={saisie.supprimerBrouillon}
                    />
                  )}

                  <GarderMonte visible={active === 'antecedents'}>
                    <MedicalHistoryForm
                      patientId={patientId}
                      lectureSeule={isComplete}
                      suite={{
                        libelle: droits.technique
                          ? 'Enregistrer et continuer'
                          : 'Enregistrer et patient suivant',
                        onContinuer: () => {
                          if (droits.technique) {
                            setActiveSection('technical');
                            setTechnicalSubsection('acuity');
                            return;
                          }
                          useGardeNavigationStore
                            .getState()
                            .demanderAvant(() =>
                              router.push(
                                accueilDuRole(currentUser?.role).href,
                              ),
                            );
                        },
                      }}
                    />
                  </GarderMonte>

                  {etape?.reservee && (
                    <EtatVide icone={Lock}>
                      Conclusion réservée au médecin et à l’agent de saisie.
                    </EtatVide>
                  )}

                  <fieldset disabled={lectureSeule} className="min-w-0">
                    {/* TECHNIQUE */}
                    {active === 'technical' && (
                      <ChildExamTechnicalPanel
                        examId={examId}
                        technicalSubsection={technicalSubsection}
                        setTechnicalSubsection={setTechnicalSubsection}
                        handleSaveTechnical={handleSaveTechnical}
                        isSaving={isSaving}
                      />
                    )}

                    {/* CLINIQUE */}
                    {active === 'clinical' && (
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
                    {active === 'complementary' && (
                      <ChildExamComplementaryPanel
                        examId={examId}
                        complementarySubsection={complementarySubsection}
                        setComplementarySubsection={setComplementarySubsection}
                        handleSaveComplementary={handleSaveComplementary}
                        isSaving={isSaving}
                        clinicalExamId={clinicalExamId}
                      />
                    )}

                    {/* CONCLUSION */}
                    {active === 'conclusion' && !etape?.reservee && (
                      <ChildExamConclusionPanel
                        examId={examId}
                        isSaving={isSaving}
                        onRequestSave={() => setShowSaveDialog(true)}
                        conclusion={conclusion}
                      />
                    )}
                  </fieldset>

                  {montrerActions && actions}
                </>
              )}
            </main>
          </FormProvider>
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
