import { zodResolver } from '@hookform/resolvers/zod';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useDicteeRelecturePayload } from '@/components/ui/dictation/use-dictee-relecture-payload';
import { useNotifications } from '@/components/ui/notifications';
import { useAdultExam } from '@/features/exams/api/adult/get-adult-exams';
import {
  useAddTechnicalData,
  useAddClinicalData,
  useCompleteAdultExam,
  useUncompleteAdultExam,
} from '@/features/exams/api/adult/mutations';
import { useAttachments } from '@/features/exams/api/attachments';
import { type SectionStatus } from '@/features/exams/components/adult-exam-types';
import {
  adultExamSchema,
  type AdultExamFormValues,
  type ClinicalSubsection,
  type Section,
  type TechnicalSubsection,
} from '@/features/exams/types/adult-exam';
import {
  SECTIONS_ALLOWED,
  TECHNICAL_SUBS,
  CLINICAL_SUBS,
} from '@/features/exams/types/adult-exam-page';
import {
  defaultBiomicroscopyAnterior,
  defaultBiomicroscopyPosterior,
} from '@/features/exams/types/schemas';
import {
  BLOCS_ADULTE,
  BLOCS_TECHNIQUES,
  BLOCS_VOLET_CLINIQUE,
  blocsExamenAdulte,
} from '@/features/exams/utils/blocs-examen';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from '@/features/exams/utils/conclusion-status';
import {
  mapTechnicalFormToApi,
  mapClinicalFormToApi,
} from '@/features/exams/utils/form-to-api-mappers';
import {
  extraireMesuresManquantes,
  type MesuresNonFaites,
} from '@/features/exams/utils/mesures-non-faites';
import { validerSection } from '@/features/exams/utils/valider-section';
import {
  usePersistentLocalTabState,
  usePersistentTabState,
  useUrlParamMirror,
} from '@/hooks/use-persistent-tab-state';
import { useUser } from '@/lib/auth';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { useSaisieExamen } from './use-saisie-examen';

const FINALISER_SANS_ENREGISTRER = {
  titre: 'Finaliser sans enregistrer ?',
  description:
    'Des modifications de cet examen ne sont pas enregistrées. Si vous finalisez maintenant, elles seront perdues.',
  libelleConfirmer: 'Finaliser sans enregistrer',
  quitte: false,
  efface: true,
};

export function useAdultExamPage() {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  const isNewExam = examId === 'new';
  const numericExamId = isNewExam ? 0 : Number(examId);

  // Persistance section + sous-sections au reload (URL pour la section, et la
  // sous-section active reflétée dans ?sub= ; mémoire par section en localStorage).
  const examScope = `guiss.tab.exam.adult.${examId}`;
  const [activeSectionRaw, setActiveSection] = usePersistentTabState({
    paramKey: 'section',
    storageKey: `${examScope}.section`,
    defaultValue: 'technical',
    allowed: SECTIONS_ALLOWED,
  });
  const activeSection = activeSectionRaw as Section;
  const [technicalSubsectionRaw, setTechnicalSubsection] =
    usePersistentLocalTabState({
      storageKey: `${examScope}.technical.sub`,
      defaultValue: 'acuity',
      allowed: TECHNICAL_SUBS,
    });
  const technicalSubsection = technicalSubsectionRaw as TechnicalSubsection;
  const [clinicalSubsectionRaw, setClinicalSubsection] =
    usePersistentLocalTabState({
      storageKey: `${examScope}.clinical.sub`,
      defaultValue: 'plaintes',
      allowed: CLINICAL_SUBS,
    });
  const clinicalSubsection = clinicalSubsectionRaw as ClinicalSubsection;

  // Reflète la sous-section active dans l'URL (?sub=) et restaure depuis l'URL au montage.
  const activeSub =
    activeSection === 'technical'
      ? technicalSubsection
      : activeSection === 'clinical'
        ? clinicalSubsection
        : '';
  const initialSub = useUrlParamMirror('sub', activeSub);
  const subAppliedRef = useRef(false);
  useEffect(() => {
    if (subAppliedRef.current) return;
    subAppliedRef.current = true;
    if (!initialSub) return;
    if (activeSection === 'technical' && TECHNICAL_SUBS.includes(initialSub)) {
      setTechnicalSubsection(initialSub);
    } else if (
      activeSection === 'clinical' &&
      CLINICAL_SUBS.includes(initialSub)
    ) {
      setClinicalSubsection(initialSub);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [sectionStatus, setSectionStatus] = useState<SectionStatus>({
    technical: {
      acuity: false,
      refraction: false,
      tension: false,
      pachymetry: false,
    },
    clinical: {
      plaintes: false,
      biomicroscopy: false,
      perimetry: false,
      attachments: false,
    },
    conclusion: false,
  });

  // =====================================================================
  // API Hooks
  // =====================================================================

  // Récupérer les données de l'examen
  const {
    data: examData,
    isLoading: isLoadingExam,
    isError: isErrorExam,
    refetch: refetchExam,
  } = useAdultExam({
    id: numericExamId,
    enabled: !isNewExam && numericExamId > 0,
  });

  // Mutations
  const { mutateAsync: addTechnical, isPending: isSavingTechnical } =
    useAddTechnicalData();
  const { mutateAsync: addClinical, isPending: isSavingClinical } =
    useAddClinicalData();
  const { mutate: completeExam, isPending: isCompleting } =
    useCompleteAdultExam();
  const { mutate: uncompleteExam, isPending: isUncompleting } =
    useUncompleteAdultExam();

  // Pièces jointes - utiliser l'ID de l'examen clinique (clinical_examen.id)
  const clinicalExamId = examData?.clinical_examen?.id;

  const { data: attachmentsData } = useAttachments({
    clinicalExamId: clinicalExamId ?? 0,
    enabled: !!clinicalExamId,
  });

  // Données patient depuis l'API
  const patient = examData?.patient
    ? {
        id: examData.patient.id.toString(),
        firstName: examData.patient.name,
        lastName: examData.patient.last_name,
        age: examData.patient.age,
        sex: examData.patient.sex === 'H' ? 'Homme' : 'Femme',
        medicalRecordNumber: examData.patient.numero_identifiant,
        hasDriver: examData.patient.has_driver ?? false,
        driverId: examData.patient.driver_id ?? null,
      }
    : {
        id: '',
        firstName: '',
        lastName: '',
        age: 0,
        sex: '',
        medicalRecordNumber: '',
        hasDriver: false,
        driverId: null,
      };

  // =====================================================================
  // Form Setup
  // =====================================================================

  const form = useForm<AdultExamFormValues>({
    resolver: zodResolver(adultExamSchema),
    defaultValues: {
      visualAcuity: {
        parinaud: null,
        parinaud_od: null,
        parinaud_og: null,
        parinaud_odg: null,
        correction: false,
        avsc_od: null,
        avsc_og: null,
        avsc_odg: null,
        avsc_od_stade: null,
        avsc_og_stade: null,
        avac_od: null,
        avac_og: null,
        avac_odg: null,
        avac_od_stade: null,
        avac_og_stade: null,
        avac_od_prescrite: null,
        avac_og_prescrite: null,
        avac_odg_prescrite: null,
      },
      refraction: {
        od_sphere: null,
        od_cylinder: null,
        od_axis: null,
        od_visual_acuity: null,
        og_sphere: null,
        og_cylinder: null,
        og_axis: null,
        og_visual_acuity: null,
        retino_od_sphere: null,
        retino_od_cylinder: null,
        retino_od_axis: null,
        retino_og_sphere: null,
        retino_og_cylinder: null,
        retino_og_axis: null,
        cyclo_od_sphere: null,
        cyclo_od_cylinder: null,
        cyclo_od_axis: null,
        cyclo_og_sphere: null,
        cyclo_og_cylinder: null,
        cyclo_og_axis: null,
        dp: null,
        cycloplegie: null,
      },
      ocularTension: { od: null, og: null },
      pachymetry: { od: null, og: null, cto_od: null, cto_og: null },
      plaintes: {
        eye_symptom: ['AUCUN'],
        autre: null,
        diplopie: false,
        diplopie_type: null,
        strabisme: false,
        strabisme_type: null,
        nystagmus: false,
        nystagmus_eye: null,
        ptosis: false,
        ptosis_eye: null,
      },
      perimetry: {
        // Aucune case cochée tant que la périmétrie n'a pas été réalisée :
        // pré-cocher « Normal » affirme un résultat clinique jamais constaté,
        // et le soignant qui n'ouvre pas cette section l'enregistre sans le
        // savoir. Le vide est valide — `PerimetrySchema` ne pose pas de
        // `.min(1)` et le modèle Django déclare
        // `ArrayField(blank=True, default=list)`.
        pbo: [],
        limite_superieure: null,
        limite_inferieure: null,
        limite_temporale_droit: null,
        limite_temporale_gauche: null,
        etendue_horizontal: null,
        score_esternmen: null,
        examens_additionnels: [],
      },
      od: {
        bp_sg_anterieur: { ...defaultBiomicroscopyAnterior },
        bp_sg_posterieur: { ...defaultBiomicroscopyPosterior },
      },
      og: {
        bp_sg_anterieur: { ...defaultBiomicroscopyAnterior },
        bp_sg_posterieur: { ...defaultBiomicroscopyPosterior },
      },
      conclusion: {
        vision: null,
        cat: null,
        traitement: null,
        observation: null,
        diagnostic_cim_11: [],
      },
    },
    mode: 'onBlur',
  });

  // Chargement et rechargement du formulaire : la saisie en cours est gardée.
  const { user } = useUser();
  const saisie = useSaisieExamen({
    form,
    type: 'adulte',
    examenId: numericExamId,
    utilisateurId: user?.id,
    blocs: BLOCS_ADULTE,
    lireBlocs: blocsExamenAdulte,
    examen: examData,
    relire: refetchExam,
  });

  // Statut des sections, d'après ce que le serveur a enregistré.
  useEffect(() => {
    if (!examData) return;
    const hasTechnical = !!examData.technical_examen;
    const hasClinical = !!examData.clinical_examen;

    setSectionStatus({
      technical: {
        acuity: hasTechnical,
        refraction: hasTechnical,
        tension: hasTechnical,
        pachymetry: hasTechnical,
      },
      clinical: {
        plaintes: hasClinical,
        biomicroscopy: hasClinical,
        perimetry: hasClinical,
        attachments: (attachmentsData?.length ?? 0) > 0,
      },
      conclusion:
        hasFilledConclusion(examData.clinical_examen?.conclusion) &&
        !conclusionEstAValider(examData.clinical_examen?.conclusion),
    });
  }, [examData, attachmentsData]);

  // =====================================================================
  // Handlers
  // =====================================================================

  const { addNotification } = useNotifications();

  /** Dit QUEL champ corriger, au lieu d'un refus du serveur sans contexte. */
  const signalerSaisie = useCallback(
    (message: string) => {
      addNotification({ type: 'error', title: 'Saisie à corriger', message });
    },
    [addNotification],
  );

  const signalerRien = useCallback(() => {
    addNotification({
      type: 'info',
      title: 'Aucune modification à enregistrer',
      message: 'Cette section est identique à ce qui est déjà enregistré.',
    });
  }, [addNotification]);

  const { enregistrer } = saisie;
  const relecture = useDicteeRelecturePayload();
  const aRelire = Object.keys(relecture).length > 0;

  const handleSaveTechnical = useCallback(async () => {
    const resultat = await enregistrer({
      blocs: BLOCS_TECHNIQUES,
      // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
      // sans valider (constate en prod sur l'examen enfant, 17/09/2026).
      valider: () =>
        validerSection(
          form,
          ['visualAcuity', 'refraction', 'ocularTension', 'pachymetry'],
          signalerSaisie,
        ),
      envoyer: (aEnvoyer, version) => {
        // Les noms de champs sont convertis (ex: od_sphere → od_s)
        const complet = mapTechnicalFormToApi(form.getValues());
        return addTechnical({
          id: numericExamId,
          version,
          data: {
            ...(aEnvoyer.has('visualAcuity') && {
              visual_acuity: complet.visual_acuity,
            }),
            ...(aEnvoyer.has('refraction') && {
              refraction: complet.refraction,
            }),
            ...(aEnvoyer.has('ocularTension') && {
              ocular_tension: complet.ocular_tension,
            }),
            ...(aEnvoyer.has('pachymetry') && {
              pachymetry: complet.pachymetry,
            }),
          },
        });
      },
    });
    if (resultat.statut === 'rien') signalerRien();
    if (resultat.statut !== 'enregistre') return;
    // The mutation already invalidates the exam detail query
    // (['exams', 'adult', id]); no manual refetch needed.
    setSectionStatus((prev) => ({
      ...prev,
      technical: {
        acuity: true,
        refraction: true,
        tension: true,
        pachymetry: true,
      },
    }));
  }, [
    addTechnical,
    enregistrer,
    form,
    numericExamId,
    signalerRien,
    signalerSaisie,
  ]);

  const handleSaveClinical = useCallback(
    async (section: 'clinical' | 'conclusion') => {
      const resultat = await enregistrer({
        blocs: [...BLOCS_VOLET_CLINIQUE, 'conclusion'],
        // Un médecin valide une conclusion préparée en l'enregistrant, même
        // sans la changer (PRE-8).
        toujours: section === 'conclusion' ? ['conclusion'] : [],
        forcer: aRelire,
        valider: () =>
          validerSection(
            form,
            ['plaintes', 'perimetry', 'od', 'og', 'conclusion'],
            signalerSaisie,
          ),
        envoyer: (aEnvoyer, version) => {
          const complet = mapClinicalFormToApi(form.getValues());
          const oeil = (cote: 'od' | 'og') => {
            const segments = {
              ...(aEnvoyer.has(`${cote}.bp_sg_anterieur`) && {
                bp_sg_anterieur: complet[cote].bp_sg_anterieur,
              }),
              ...(aEnvoyer.has(`${cote}.bp_sg_posterieur`) && {
                bp_sg_posterieur: complet[cote].bp_sg_posterieur,
              }),
            };
            return Object.keys(segments).length > 0 && { [cote]: segments };
          };
          return addClinical({
            id: numericExamId,
            version,
            data: {
              ...(aEnvoyer.has('plaintes') && { plaintes: complet.plaintes }),
              ...(aEnvoyer.has('perimetry') && {
                perimetry: complet.perimetry,
              }),
              ...oeil('od'),
              ...oeil('og'),
              ...(aEnvoyer.has('conclusion') && {
                conclusion: complet.conclusion,
              }),
            },
          });
        },
      });
      if (resultat.statut === 'rien') signalerRien();
      if (resultat.statut !== 'enregistre') return;
      setSectionStatus((prev) => ({
        ...prev,
        clinical: {
          ...prev.clinical,
          plaintes: true,
          biomicroscopy: true,
          perimetry: true,
        },
        // Une conclusion à valider n'est pas « faite » (PRE-8).
        conclusion: !conclusionEstAValider(
          resultat.examen.clinical_examen?.conclusion,
        ),
      }));
    },
    [
      aRelire,
      addClinical,
      enregistrer,
      form,
      numericExamId,
      signalerRien,
      signalerSaisie,
    ],
  );

  const handleSaveSection = useCallback(
    async (section: Section) => {
      // Un examen finalisé est en lecture seule : il doit être explicitement
      // rouvert avant toute modification (intégrité du dossier médical).
      if (examData?.is_completed) {
        return;
      }
      if (section === 'technical') {
        await handleSaveTechnical();
      } else if (section === 'clinical' || section === 'conclusion') {
        await handleSaveClinical(section);
      }
    },
    [handleSaveTechnical, handleSaveClinical, examData?.is_completed],
  );

  // Mesures exigées par le protocole et absentes, en attente d'un motif.
  const [mesuresManquantes, setMesuresManquantes] = useState<string[] | null>(
    null,
  );

  const { abandonner } = saisie;
  const finaliser = useCallback(
    (motifs?: MesuresNonFaites) => {
      setShowSaveDialog(false);
      completeExam(
        {
          id: numericExamId,
          ...(motifs && {
            data: { mark_completed: true, mesures_non_faites: motifs },
          }),
        },
        {
          onSuccess: () => {
            setMesuresManquantes(null);
            // Enregistré, ou abandon confirmé juste avant.
            abandonner();
            if (patient.hasDriver && patient.driverId) {
              router.push(`/conducteurs/${patient.driverId}`);
            } else {
              router.push(`/patients/${patient.id}`);
            }
          },
          onError: (erreur) => {
            const manquantes = extraireMesuresManquantes(erreur);
            if (manquantes) setMesuresManquantes(manquantes);
          },
        },
      );
    },
    [
      abandonner,
      completeExam,
      numericExamId,
      patient.id,
      patient.hasDriver,
      patient.driverId,
      router,
    ],
  );

  const handleFinalizeExam = useCallback(() => {
    setShowSaveDialog(false);
    useGardeNavigationStore
      .getState()
      .demanderAvant(() => finaliser(), FINALISER_SANS_ENREGISTRER);
  }, [finaliser]);

  const handleUncompleteExam = useCallback(() => {
    uncompleteExam({ id: numericExamId });
  }, [uncompleteExam, numericExamId]);

  // Marque la sous-section "pièces jointes" comme complétée après un upload.
  const handleAttachmentUploaded = useCallback(() => {
    setSectionStatus((prev) => ({
      ...prev,
      clinical: { ...prev.clinical, attachments: true },
    }));
  }, []);

  // Calcul de la progression
  const technicalCompleted = Object.values(sectionStatus.technical).filter(
    Boolean,
  ).length;
  const clinicalCompleted = Object.values(sectionStatus.clinical).filter(
    Boolean,
  ).length;
  const totalTechnical = 4;
  const totalClinical = 4;
  const isComplete = examData?.is_completed ?? false;
  const isSaving = isSavingTechnical || isSavingClinical;

  // =====================================================================
  // Loading & Error States
  // =====================================================================

  return {
    activeSection,
    clinicalCompleted,
    clinicalExamId,
    clinicalSubsection,
    examData,
    examId,
    finaliser,
    form,
    handleAttachmentUploaded,
    handleFinalizeExam,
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
    setMesuresManquantes,
    setShowSaveDialog,
    setTechnicalSubsection,
    showSaveDialog,
    technicalCompleted,
    technicalSubsection,
    totalClinical,
    totalTechnical,
  };
}
