'use client';

import { useRouter } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';

import { Header } from '@/components/layouts/header';
import { AppSidebar } from '@/components/layouts/sidebar';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import {
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { SidebarInset } from '@/components/ui/sidebar';
import { BrouillonBandeau } from '@/features/exams/components/brouillon-bandeau';
import { ChildExamClinicalPanel } from '@/features/exams/components/child-exam-clinical-panel';
import { ChildExamComplementaryPanel } from '@/features/exams/components/child-exam-complementary-panel';
import { ChildExamSidebar } from '@/features/exams/components/child-exam-sidebar';
import { ChildExamTechnicalPanel } from '@/features/exams/components/child-exam-technical-panel';
import { EtapeConclusion } from '@/features/exams/components/conclusion/etape-conclusion';
import {
  LARGEUR_PANNEAU_EXAMEN,
  PanneauExamenRepliable,
} from '@/features/exams/components/panneau-examen-repliable';
import { useOrdonnanceEnCours } from '@/features/exams/hooks/use-ordonnance-en-cours';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import type { DemandeTerminer } from '@/features/exams/hooks/use-terminer-examen';
import type { ExamenChildDetailApi } from '@/features/exams/types/api-schemas';
import { type ChildExamFormValues } from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ComplementarySubsection,
  SectionStatus,
  sections,
} from '@/features/exams/types/child-exam-page';
import {
  ongletsComplementairesEnfant,
  ongletsTechniquesEnfant,
} from '@/features/exams/utils/statut-sections';
import { BanniereAntecedents } from '@/features/patients/components/banniere-antecedents';
import { ActionsSignalementExamen } from '@/features/signalements/components/actions-signalement-examen';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { cn } from '@/lib/utils';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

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
  complementarySubsection: ComplementarySubsection;
  setComplementarySubsection: (s: ComplementarySubsection) => void;
  sectionStatus: SectionStatus;
  handleSaveTechnical: () => Promise<boolean>;
  handleSaveClinical: () => Promise<boolean>;
  handleSaveComplementary: () => Promise<boolean>;
  handleSaveConclusion: () => Promise<boolean>;
  terminer: (demande: DemandeTerminer) => unknown;
  mesuresManquantes: string[] | null;
  isSaving: boolean;
  clinicalExamId?: number;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
  examen?: ExamenChildDetailApi;
  isComplete: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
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
    complementarySubsection,
    setComplementarySubsection,
    sectionStatus,
    handleSaveTechnical,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    terminer,
    mesuresManquantes,
    isSaving,
    clinicalExamId,
    dicteeNonRelue,
    examen,
    isComplete,
    isCompleting,
    isUncompleting,
    handleUncompleteExam,
  } = props;
  const router = useRouter();
  const { user } = useUser();
  const droits = useMyCapabilities();
  const ecritMesures = hasCapability(
    droits.data,
    CAPABILITY.EXAMS_TECHNICAL_WRITE,
  );
  const ecritClinique = hasCapability(
    droits.data,
    CAPABILITY.EXAMS_CLINICAL_WRITE,
  );
  const ordonnance = useOrdonnanceEnCours({
    type: 'enfant',
    examId: numericExamId,
  });

  const completedCount = sections.filter((s) => sectionStatus[s.id]).length;
  const estEtroit = useIsMobile(LARGEUR_PANNEAU_EXAMEN);

  const panneau = (
    <ChildExamSidebar
      patient={patient}
      visibleSections={sections}
      completedCount={completedCount}
      totalCount={sections.length}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      sectionStatus={sectionStatus}
    />
  );

  // Le technicien finit sur l'examen clinique : la suite n'est pas à lui.
  const technicienSeul = ecritMesures && !ecritClinique;
  const apresClinique = () => {
    if (!technicienSeul) {
      setActiveSection('complementary');
      return;
    }
    useGardeNavigationStore
      .getState()
      .demanderAvant(() => router.push(accueilDuRole(user?.role).href));
  };

  const contenu = () => {
    if (droits.isPending) return <EtatVerificationDroits />;
    if (!droits.data) return <EtatErreurDroits onReessayer={droits.refetch} />;
    if (activeSection === 'technical') {
      return (
        <ChildExamTechnicalPanel
          examId={examId}
          technicalSubsection={technicalSubsection}
          setTechnicalSubsection={setTechnicalSubsection}
          faits={examen && ongletsTechniquesEnfant(examen)}
          alertes={examen?.alertes_saisie ?? []}
          lecture={isComplete || !ecritMesures}
          isSaving={isSaving}
          handleSaveTechnical={handleSaveTechnical}
          onContinuer={() => setActiveSection('clinical')}
        />
      );
    }
    if (activeSection === 'clinical') {
      return (
        <ChildExamClinicalPanel
          lecture={isComplete || !ecritMesures}
          isSaving={isSaving}
          handleSaveClinical={handleSaveClinical}
          dernier={technicienSeul}
          onContinuer={apresClinique}
        />
      );
    }
    if (activeSection === 'complementary') {
      return (
        <ChildExamComplementaryPanel
          complementarySubsection={complementarySubsection}
          setComplementarySubsection={setComplementarySubsection}
          faits={examen && ongletsComplementairesEnfant(examen)}
          lecture={isComplete || !ecritClinique}
          isSaving={isSaving}
          handleSaveComplementary={handleSaveComplementary}
          clinicalExamId={clinicalExamId}
          onContinuer={() => setActiveSection('conclusion')}
        />
      );
    }
    return (
      examen && (
        <EtapeConclusion
          type="enfant"
          examen={examen}
          retourHref={`/patients/${patient.id}`}
          ordonnance={ordonnance}
          isSaving={isSaving}
          isCompleting={isCompleting}
          isUncompleting={isUncompleting}
          mesuresManquantes={mesuresManquantes}
          conclusionModifiee={() => saisie.blocModifie('conclusion')}
          onEnregistrer={handleSaveConclusion}
          onTerminer={terminer}
          onRouvrir={handleUncompleteExam}
        />
      )
    );
  };

  return (
    <>
      <AppSidebar />

      <SidebarInset>
        <Header
          title="Examen Enfant"
          soleil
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

                  {/* Examen terminé = lecture seule tant qu'il n'est pas rouvert */}
                  {isComplete && activeSection !== 'conclusion' && (
                    <Bandeau ton="info" className="mb-4">
                      Examen terminé, en lecture seule. Il se rouvre depuis la
                      conclusion.
                    </Bandeau>
                  )}

                  {!isComplete && (
                    <BrouillonBandeau
                      date={saisie.brouillonPropose}
                      onReprendre={saisie.reprendreBrouillon}
                      onSupprimer={saisie.supprimerBrouillon}
                    />
                  )}

                  {contenu()}
                </main>
              </FormProvider>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>
    </>
  );
}
