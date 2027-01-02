'use client';

import { Lock } from 'lucide-react';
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
import { SidebarInset } from '@/components/ui/sidebar';
import { paths } from '@/config/paths';
import { BrouillonBandeau } from '@/features/exams/components/brouillon-bandeau';
import { ChildExamClinicalPanel } from '@/features/exams/components/child-exam-clinical-panel';
import { ChildExamComplementaryPanel } from '@/features/exams/components/child-exam-complementary-panel';
import { ChildExamTechnicalPanel } from '@/features/exams/components/child-exam-technical-panel';
import { EtapeConclusion } from '@/features/exams/components/conclusion/etape-conclusion';
import {
  LARGEUR_PANNEAU_EXAMEN,
  PanneauEtapes,
} from '@/features/exams/components/panneau-etapes';
import { useDroitsSaisie } from '@/features/exams/hooks/use-droits-saisie';
import { useOrdonnanceEnCours } from '@/features/exams/hooks/use-ordonnance-en-cours';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import type { DemandeTerminer } from '@/features/exams/hooks/use-terminer-examen';
import type { ExamenChildDetailApi } from '@/features/exams/types/api-schemas';
import { type ChildExamFormValues } from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ComplementarySubsection,
} from '@/features/exams/types/child-exam-page';
import { alertesNonMontrees } from '@/features/exams/utils/alertes-enfant';
import {
  avancementEnfant,
  etapeOuverte,
  etapesExamen,
  type IdEtape,
} from '@/features/exams/utils/etapes-examen';
import {
  ongletsComplementairesEnfant,
  ongletsTechniquesEnfant,
} from '@/features/exams/utils/statut-sections';
import { useAntecedent } from '@/features/patients/api/antecedent';
import { MedicalHistoryForm } from '@/features/patients/components/medical-history-form';
import { antecedentsDemandes } from '@/features/patients/utils/antecedents-demandes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { accueilDuRole, retourDepuisExamen } from '@/lib/authorization';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { GarderMonte } from '../../_garder-monte';

interface ChildExamContentProps {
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
  complementarySubsection: ComplementarySubsection;
  setComplementarySubsection: (s: ComplementarySubsection) => void;
  handleSaveTechnical: () => Promise<boolean>;
  handleSaveClinical: () => Promise<boolean>;
  handleSaveComplementary: () => Promise<boolean>;
  handleSaveConclusion: () => Promise<boolean>;
  terminer: (demande: DemandeTerminer) => unknown;
  mesuresManquantes: string[] | null;
  isSaving: boolean;
  clinicalExamId?: number;
  ouvrirClinique: () => Promise<number | null>;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
  isComplete: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  handleUncompleteExam: () => void;
}

export function ChildExamContent(props: ChildExamContentProps) {
  const {
    numericExamId,
    examen,
    patient,
    form,
    saisie,
    activeSection,
    setActiveSection,
    technicalSubsection,
    setTechnicalSubsection,
    complementarySubsection,
    setComplementarySubsection,
    handleSaveTechnical,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    terminer,
    mesuresManquantes,
    isSaving,
    clinicalExamId,
    ouvrirClinique,
    dicteeNonRelue,
    isComplete,
    isCompleting,
    isUncompleting,
    handleUncompleteExam,
  } = props;
  const router = useRouter();
  const estEtroit = useIsMobile(LARGEUR_PANNEAU_EXAMEN);

  const ordonnance = useOrdonnanceEnCours({
    type: 'enfant',
    examId: numericExamId,
    examen,
  });
  const retourHref = paths.patients.detail.getHref(patient.id);
  const { user: currentUser } = useUser();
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
      retour={retourDepuisExamen(currentUser?.role, retourHref)}
      etroit={estEtroit}
    />
  );

  const quitter = () =>
    useGardeNavigationStore
      .getState()
      .demanderAvant(() => router.push(accueilDuRole(currentUser?.role).href));
  // Le technicien finit sur la clinique : la suite n'est pas à lui.
  const dernier = !isComplete && !droits.clinique;

  return (
    <>
      <AppSidebar />

      <SidebarInset>
        <Header
          title="Examen enfant"
          soleil
          patientName={`${patient.lastName}, ${patient.firstName}`}
        />
        <DicteeNonRelueNotice champs={dicteeNonRelue} />

        <div className="flex flex-1 overflow-hidden">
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
                  {isComplete && active !== 'conclusion' && (
                    <Bandeau icone={Lock}>
                      {active === 'antecedents' ? (
                        <>
                          Examen terminé, en lecture seule. Les antécédents se
                          corrigent encore : ils sont à la fiche du patient.
                        </>
                      ) : (
                        <>
                          Examen terminé, en lecture seule.
                          {droits.conclusion &&
                            ' Pour le modifier, rouvrez-le depuis l’étape Conclusion.'}
                        </>
                      )}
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
                      suite={{
                        libelle: droits.technique
                          ? 'Enregistrer et continuer'
                          : 'Enregistrer et patient suivant',
                        onContinuer: () => {
                          if (!droits.technique) {
                            return isComplete
                              ? setActiveSection('conclusion')
                              : quitter();
                          }
                          setActiveSection('technical');
                          setTechnicalSubsection('acuity');
                        },
                      }}
                    />
                  </GarderMonte>

                  {active === 'technical' && (
                    <ChildExamTechnicalPanel
                      technicalSubsection={technicalSubsection}
                      setTechnicalSubsection={setTechnicalSubsection}
                      faits={examen && ongletsTechniquesEnfant(examen)}
                      alertes={examen ? alertesNonMontrees(examen) : []}
                      lecture={lectureSeule}
                      isSaving={isSaving}
                      handleSaveTechnical={handleSaveTechnical}
                      onContinuer={() => setActiveSection('clinical')}
                    />
                  )}

                  {active === 'clinical' && (
                    <ChildExamClinicalPanel
                      lecture={lectureSeule}
                      isSaving={isSaving}
                      handleSaveClinical={handleSaveClinical}
                      dernier={dernier}
                      onContinuer={() =>
                        dernier ? quitter() : setActiveSection('complementary')
                      }
                    />
                  )}

                  {active === 'complementary' && (
                    <ChildExamComplementaryPanel
                      complementarySubsection={complementarySubsection}
                      setComplementarySubsection={setComplementarySubsection}
                      faits={examen && ongletsComplementairesEnfant(examen)}
                      lecture={lectureSeule}
                      isSaving={isSaving}
                      handleSaveComplementary={handleSaveComplementary}
                      clinicalExamId={clinicalExamId}
                      ouvrirClinique={ouvrirClinique}
                      onContinuer={() => setActiveSection('conclusion')}
                    />
                  )}

                  {active === 'conclusion' && examen && (
                    <EtapeConclusion
                      type="enfant"
                      examen={examen}
                      retourHref={retourHref}
                      ordonnance={ordonnance}
                      isSaving={isSaving}
                      isCompleting={isCompleting}
                      isUncompleting={isUncompleting}
                      mesuresManquantes={mesuresManquantes}
                      conclusionModifiee={() =>
                        saisie.blocModifie('conclusion')
                      }
                      onEnregistrer={handleSaveConclusion}
                      onTerminer={terminer}
                      onRouvrir={handleUncompleteExam}
                    />
                  )}
                </>
              )}
            </main>
          </FormProvider>
        </div>
      </SidebarInset>
    </>
  );
}
