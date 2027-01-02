'use client';

import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { Header } from '@/components/layouts/header';
import { AppSidebar } from '@/components/layouts/sidebar';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import {
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import {
  PiedEcran,
  type RetourSaisie,
} from '@/components/ui/pied-ecran/pied-ecran';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  PermisConducteur,
  SaisieAccidents,
} from '@/features/drivers/components/conduite-examen';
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
import {
  type ClinicalSubsection,
  type Section,
  type TechnicalSubsection,
} from '@/features/exams/types/adult-exam';
import type { ExamenAdultDetailApi } from '@/features/exams/types/api-schemas';
import { conclusionEstAValider } from '@/features/exams/utils/conclusion-status';
import {
  avancementAdulte,
  etapeOuverte,
  etapesExamen,
  type IdEtape,
} from '@/features/exams/utils/etapes-examen';
import {
  BLOCS_ECRANS,
  type Ecran,
  ecranSuivant,
  titreEcran,
} from '@/features/exams/utils/parcours-examen';
import { useAntecedent } from '@/features/patients/api/antecedent';
import { MedicalHistoryForm } from '@/features/patients/components/medical-history-form';
import { antecedentsDemandes } from '@/features/patients/utils/antecedents-demandes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUser } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { GarderMonte } from '../../_garder-monte';

interface AdultExamContentProps {
  examId: string;
  numericExamId: number;
  isNewExam: boolean;
  examen: ExamenAdultDetailApi | undefined;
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
  handleSaveSection: (
    section: Section,
    ecran?: readonly string[],
  ) => Promise<boolean>;
  /** Ce que dit le bas de l'écran après un enregistrement. */
  retour: RetourSaisie | null;
  setRetour: (retour: RetourSaisie | null) => void;
  handleFinalizeExam: () => void;
  handleUncompleteExam: () => void;
  isComplete: boolean;
  isSaving: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  // Attachments
  clinicalExamId?: number;
  ouvrirClinique: () => Promise<number | null>;
  /** Champs dictés enregistrés sans relecture, renvoyés par l'API. */
  dicteeNonRelue?: readonly string[];
  onUploaded?: () => void;
}

export function AdultExamContent(props: AdultExamContentProps) {
  const {
    examId,
    numericExamId,
    isNewExam,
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
    showSaveDialog,
    setShowSaveDialog,
    sectionStatus,
    handleSaveSection,
    retour,
    setRetour,
    handleFinalizeExam,
    handleUncompleteExam,
    isComplete,
    isSaving,
    isCompleting,
    isUncompleting,
    clinicalExamId,
    ouvrirClinique,
    dicteeNonRelue,
    onUploaded,
  } = props;
  const router = useRouter();
  // PRE-8 : conclusion préparée par la saisie, en attente d'un médecin.
  const conclusion = examen?.clinical_examen?.conclusion;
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

  const [fichierEnAttente, setFichierEnAttente] = useState(false);
  const [medicamentDialogOpen, setMedicamentDialogOpen] = useState(false);
  const [optiqueDialogOpen, setOptiqueDialogOpen] = useState(false);

  const estEtroit = useIsMobile(LARGEUR_PANNEAU_EXAMEN);

  // Étapes, selon les droits donnés par le serveur et ce qui est enregistré.
  const { droits, connus, enErreur, refetch } = useDroitsSaisie();
  const patientId = Number(patient.id);
  const { data: antecedents } = useAntecedent({
    patientId,
    enabled: droits.patient,
  });
  const etapesPour = (active?: IdEtape) =>
    etapesExamen({
      conducteur: patient.hasDriver,
      termine: isComplete,
      droits,
      active,
      avancement: {
        ...(examen && avancementAdulte(examen)),
        antecedents: antecedentsDemandes(antecedents) ? 'fait' : 'vide',
      },
    });
  const active = etapeOuverte(etapesPour(), activeSection);
  const etapes = etapesPour(active);
  const etape = etapes.find(({ id }) => id === active);
  // L'accueil lit et écrit les commentaires sans voir le volet médical.
  const commentairesSeuls =
    activeSection === 'clinical' &&
    clinicalSubsection === 'comments' &&
    active !== 'clinical';

  const ouvrir = ({ section, sub }: Ecran) => {
    setFichierEnAttente(false);
    setActiveSection(section as Section);
    if (section === 'technical' && sub) {
      setTechnicalSubsection(sub as TechnicalSubsection);
    } else if (section === 'clinical' && sub) {
      setClinicalSubsection(sub as ClinicalSubsection);
    }
  };
  const ouvrirALaMain = (ecran: Ecran) => {
    setRetour(null);
    ouvrir(ecran);
  };

  const sub =
    active === 'technical'
      ? technicalSubsection
      : active === 'clinical'
        ? clinicalSubsection
        : undefined;
  const lectureSeule = isComplete || (etape?.lectureSeule ?? true);
  const suivant =
    active &&
    ecranSuivant(etapes, { section: active, sub }, { enLecture: lectureSeule });
  const libelleSuite = suivant
    ? 'Enregistrer et continuer'
    : 'Enregistrer et patient suivant';
  const continuer = (bilan?: RetourSaisie) => {
    if (bilan) setRetour(bilan);
    if (suivant) ouvrir(suivant);
    else {
      useGardeNavigationStore
        .getState()
        .demanderAvant(() =>
          router.push(accueilDuRole(currentUser?.role).href),
        );
    }
  };
  const enregistrerEtContinuer = async () => {
    if (active !== 'technical' && active !== 'clinical') return;
    if (await handleSaveSection(active, sub && BLOCS_ECRANS[sub])) continuer();
  };

  const continuerApresFichiers = () => {
    if (!fichierEnAttente) return continuer();
    setRetour({
      ton: 'erreur',
      texte: 'Joignez le fichier choisi, ou annulez-le.',
    });
  };

  const pied = (() => {
    if (sub === 'comments') {
      const conclusion = etapes.find(
        ({ id, reservee }) => id === 'conclusion' && !reservee,
      );
      return (
        conclusion && (
          <PiedEcran
            libelle="Aller à la conclusion"
            onContinuer={() => ouvrirALaMain({ section: 'conclusion' })}
          />
        )
      );
    }
    if (lectureSeule) {
      const cible = suivant ?? null;
      return (
        cible && (
          <PiedEcran
            libelle={titreEcran(etapes, cible)}
            secondaire
            onContinuer={() => ouvrirALaMain(cible)}
          />
        )
      );
    }
    return (
      <PiedEcran
        libelle={libelleSuite}
        onContinuer={
          sub === 'attachments'
            ? continuerApresFichiers
            : enregistrerEtContinuer
        }
        enCours={isSaving}
        disabled={isNewExam}
        retour={retour}
      />
    );
  })();

  const panneau = (
    <PanneauEtapes
      patient={{
        nom: `${patient.firstName} ${patient.lastName}`,
        age: patient.age,
        sexe: examen?.patient.sex ?? '',
        enfant: false,
        conducteur: patient.hasDriver,
      }}
      dateExamen={examen?.created}
      site={examen?.site?.libelle}
      termine={isComplete}
      etapes={etapes}
      active={commentairesSeuls ? undefined : active}
      onOuvrir={(section) => ouvrirALaMain({ section })}
      retour={
        patient.hasDriver && patient.driverId
          ? {
              href: `/conducteurs/${patient.driverId}`,
              texte: 'Retour au conducteur',
            }
          : { href: `/patients/${patient.id}`, texte: 'Retour au patient' }
      }
      etroit={estEtroit}
    />
  );

  const actions = (
    <AdultExamSidebar
      examId={examId}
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
          soleil
          patientName={`${patient.lastName}, ${patient.firstName}`}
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

          {connus && !estEtroit && panneau}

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
                      ' Pour le modifier, rouvrez-le depuis l’étape Conclusion.'}
                  </Bandeau>
                )}

                {!isComplete && (
                  <BrouillonBandeau
                    date={saisie.brouillonPropose}
                    onReprendre={saisie.reprendreBrouillon}
                    onSupprimer={saisie.supprimerBrouillon}
                  />
                )}

                {/* Ces deux étapes ont leur propre formulaire : elles restent
                    montées pour ne pas perdre ce qui y est tapé. */}
                <GarderMonte
                  visible={active === 'antecedents' && !commentairesSeuls}
                >
                  <MedicalHistoryForm
                    patientId={patientId}
                    hasDriver={patient.hasDriver}
                    suite={{ libelle: libelleSuite, onContinuer: continuer }}
                    lectureSeule={isComplete}
                  />
                </GarderMonte>
                <GarderMonte
                  visible={active === 'experience' && !commentairesSeuls}
                >
                  <AdultExamExperiencePanel
                    examId={numericExamId}
                    dateExamen={examen?.created}
                    lectureSeule={isComplete}
                    permis={
                      patient.driverId ? (
                        <PermisConducteur driverId={patient.driverId} />
                      ) : null
                    }
                    saisieAccidents={
                      patient.driverId
                        ? ({ onDone }) => (
                            <SaisieAccidents
                              driverId={patient.driverId as number}
                              onDone={onDone}
                            />
                          )
                        : undefined
                    }
                    suite={{ libelle: libelleSuite, onContinuer: continuer }}
                  />
                </GarderMonte>

                <FormProvider {...form}>
                  {active === 'technical' && (
                    <AdultExamTechnicalPanel
                      technicalSubsection={technicalSubsection}
                      setTechnicalSubsection={(onglet) =>
                        ouvrirALaMain({ section: 'technical', sub: onglet })
                      }
                      sectionStatus={sectionStatus}
                      lectureSeule={lectureSeule}
                      pied={pied}
                    />
                  )}

                  {(active === 'clinical' || commentairesSeuls) && (
                    <AdultExamClinicalPanel
                      examId={numericExamId}
                      clinicalSubsection={clinicalSubsection}
                      setClinicalSubsection={(onglet) =>
                        ouvrirALaMain({ section: 'clinical', sub: onglet })
                      }
                      sectionStatus={sectionStatus}
                      conducteur={patient.hasDriver}
                      lectureSeule={lectureSeule}
                      termine={isComplete}
                      commentairesSeuls={commentairesSeuls}
                      clinicalExamId={clinicalExamId}
                      ouvrirClinique={ouvrirClinique}
                      onUploaded={onUploaded}
                      onFichierEnAttente={(enAttente) => {
                        setFichierEnAttente(enAttente);
                        setRetour(null);
                      }}
                      pied={commentairesSeuls ? null : pied}
                    />
                  )}

                  {active === 'conclusion' &&
                    !commentairesSeuls &&
                    (etape?.reservee ? (
                      <EtatVide icone={Lock}>
                        Conclusion réservée au médecin et à l’agent de saisie.
                      </EtatVide>
                    ) : (
                      <>
                        <fieldset disabled={isComplete} className="min-w-0">
                          <AdultExamConclusionPanel
                            handleSaveSection={handleSaveSection}
                            isSaving={isSaving}
                            isDriver={patient.hasDriver}
                            conclusion={conclusion}
                            examId={numericExamId}
                          />
                        </fieldset>
                        {actions}
                      </>
                    ))}
                </FormProvider>
              </>
            )}
          </main>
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
