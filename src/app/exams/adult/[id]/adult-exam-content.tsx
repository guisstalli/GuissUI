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
import {
  PiedEcran,
  type RetourSaisie,
} from '@/components/ui/pied-ecran/pied-ecran';
import { SidebarInset } from '@/components/ui/sidebar';
import { paths } from '@/config/paths';
import {
  PermisConducteur,
  SaisieAccidents,
} from '@/features/drivers/components/conduite-examen';
import { AdultExamClinicalPanel } from '@/features/exams/components/adult-exam-clinical-panel';
import { AdultExamExperiencePanel } from '@/features/exams/components/adult-exam-experience-panel';
import { AdultExamTechnicalPanel } from '@/features/exams/components/adult-exam-technical-panel';
import {
  type AdultExamForm,
  type AdultExamPatient,
  type SectionStatus,
} from '@/features/exams/components/adult-exam-types';
import { BrouillonBandeau } from '@/features/exams/components/brouillon-bandeau';
import { EtapeConclusion } from '@/features/exams/components/conclusion/etape-conclusion';
import {
  LARGEUR_PANNEAU_EXAMEN,
  PanneauEtapes,
} from '@/features/exams/components/panneau-etapes';
import { useDroitsSaisie } from '@/features/exams/hooks/use-droits-saisie';
import { useOrdonnanceEnCours } from '@/features/exams/hooks/use-ordonnance-en-cours';
import type { SaisieExamen } from '@/features/exams/hooks/use-saisie-examen';
import type { DemandeTerminer } from '@/features/exams/hooks/use-terminer-examen';
import {
  type ClinicalSubsection,
  type Section,
  type TechnicalSubsection,
} from '@/features/exams/types/adult-exam';
import type { ExamenAdultDetailApi } from '@/features/exams/types/api-schemas';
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
  sectionStatus: SectionStatus;
  handleSaveSection: (
    section: Section,
    ecran?: readonly string[],
  ) => Promise<boolean>;
  /** Ce que dit le bas de l'écran après un enregistrement. */
  retour: RetourSaisie | null;
  setRetour: (retour: RetourSaisie | null) => void;
  terminer: (demande: DemandeTerminer) => unknown;
  mesuresManquantes: string[] | null;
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
    sectionStatus,
    handleSaveSection,
    retour,
    setRetour,
    terminer,
    mesuresManquantes,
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
  const ordonnance = useOrdonnanceEnCours({
    type: 'adulte',
    examId: numericExamId,
    examen,
  });
  const retourHref = paths.patients.detail.getHref(patient.id);

  const { user: currentUser } = useUser();

  const [fichierEnAttente, setFichierEnAttente] = useState(false);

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
      retour={{ href: retourHref, texte: 'Retour au patient' }}
      etroit={estEtroit}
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

                {/* Ces deux étapes ont leur propre formulaire : elles restent
                    montées pour ne pas perdre ce qui y est tapé. */}
                <GarderMonte
                  visible={active === 'antecedents' && !commentairesSeuls}
                >
                  <MedicalHistoryForm
                    patientId={patientId}
                    hasDriver={patient.hasDriver}
                    suite={{ libelle: libelleSuite, onContinuer: continuer }}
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

                  {/* Hors du cadre désactivé : un examen terminé se rouvre et
                      s'imprime d'ici. */}
                  {active === 'conclusion' && !commentairesSeuls && examen && (
                    <>
                      {retour && retour.ton !== 'succes' && (
                        <Bandeau
                          ton={retour.ton === 'erreur' ? 'anormal' : undefined}
                        >
                          {retour.texte}
                        </Bandeau>
                      )}
                      <EtapeConclusion
                        type="adulte"
                        examen={examen}
                        conducteur={patient.hasDriver}
                        retourHref={retourHref}
                        ordonnance={ordonnance}
                        isSaving={isSaving}
                        isCompleting={isCompleting}
                        isUncompleting={isUncompleting}
                        mesuresManquantes={mesuresManquantes}
                        conclusionModifiee={() =>
                          saisie.blocModifie('conclusion')
                        }
                        onEnregistrer={() => handleSaveSection('conclusion')}
                        onTerminer={terminer}
                        onRouvrir={handleUncompleteExam}
                      />
                    </>
                  )}
                </FormProvider>
              </>
            )}
          </main>
        </div>
      </SidebarInset>
    </>
  );
}
