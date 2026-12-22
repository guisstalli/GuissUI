import { zodResolver } from '@hookform/resolvers/zod';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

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
  mapVisualAcuityApiToForm,
  mapRefractionApiToForm,
  mapOcularTensionApiToForm,
  mapPachymetryApiToForm,
  mapPlaintesApiToForm,
  mapBiomicroscopyAnteriorApiToForm,
  mapBiomicroscopyPosteriorApiToForm,
  mapPerimetryApiToForm,
  mapConclusionApiToForm,
} from '@/features/exams/utils/api-to-form-mappers';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from '@/features/exams/utils/conclusion-status';
import { setSectionValues } from '@/features/exams/utils/form-hydration';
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

  const hasAnalyticsContext = !isNewExam && numericExamId > 0;

  // =====================================================================
  // API Hooks
  // =====================================================================

  // Récupérer les données de l'examen
  const {
    data: examData,
    isLoading: isLoadingExam,
    isError: isErrorExam,
  } = useAdultExam({
    id: numericExamId,
    enabled: !isNewExam && numericExamId > 0,
  });

  // Mutations
  const { mutate: addTechnical, isPending: isSavingTechnical } =
    useAddTechnicalData();
  const { mutate: addClinical, isPending: isSavingClinical } =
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

  // Charger les données de l'examen dans le formulaire
  useEffect(() => {
    if (examData) {
      // Mettre à jour le statut des sections en fonction des données existantes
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

      // Charger les données techniques
      if (examData.technical_examen) {
        const tech = examData.technical_examen;
        const visualAcuity = mapVisualAcuityApiToForm(tech.visual_acuity);
        const refraction = mapRefractionApiToForm(tech.refraction);
        const ocularTension = mapOcularTensionApiToForm(tech.ocular_tension);
        const pachymetry = mapPachymetryApiToForm(tech.pachymetry);

        if (visualAcuity)
          setSectionValues(form as never, 'visualAcuity', visualAcuity);
        if (refraction)
          setSectionValues(form as never, 'refraction', refraction);
        if (ocularTension)
          setSectionValues(form as never, 'ocularTension', ocularTension);
        if (pachymetry)
          setSectionValues(form as never, 'pachymetry', pachymetry);
      }

      // Charger les données cliniques
      if (examData.clinical_examen) {
        const clin = examData.clinical_examen;
        const plaintes = mapPlaintesApiToForm(clin.plaintes);
        const perimetry = mapPerimetryApiToForm(clin.perimetry);
        const conclusion = mapConclusionApiToForm(clin.conclusion);

        if (plaintes) setSectionValues(form as never, 'plaintes', plaintes);
        if (perimetry) setSectionValues(form as never, 'perimetry', perimetry);

        if (clin.od) {
          const odAnterior = mapBiomicroscopyAnteriorApiToForm(
            clin.od.bp_sg_anterieur,
          );
          const odPosterior = mapBiomicroscopyPosteriorApiToForm(
            clin.od.bp_sg_posterieur,
          );
          if (odAnterior)
            setSectionValues(form as never, 'od.bp_sg_anterieur', odAnterior);
          if (odPosterior)
            setSectionValues(form as never, 'od.bp_sg_posterieur', odPosterior);
        }
        if (clin.og) {
          const ogAnterior = mapBiomicroscopyAnteriorApiToForm(
            clin.og.bp_sg_anterieur,
          );
          const ogPosterior = mapBiomicroscopyPosteriorApiToForm(
            clin.og.bp_sg_posterieur,
          );
          if (ogAnterior)
            setSectionValues(form as never, 'og.bp_sg_anterieur', ogAnterior);
          if (ogPosterior)
            setSectionValues(form as never, 'og.bp_sg_posterieur', ogPosterior);
        }
        if (conclusion)
          setSectionValues(form as never, 'conclusion', conclusion);
      }
    }
  }, [examData, attachmentsData, form, hasAnalyticsContext]);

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

  const handleSaveTechnical = useCallback(async () => {
    // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
    // sans valider (constate en prod sur l'examen enfant, 17/09/2026).
    if (
      !(await validerSection(
        form,
        ['visualAcuity', 'refraction', 'ocularTension', 'pachymetry'],
        signalerSaisie,
      ))
    )
      return;
    const formData = {
      visualAcuity: form.getValues('visualAcuity'),
      refraction: form.getValues('refraction'),
      ocularTension: form.getValues('ocularTension'),
      pachymetry: form.getValues('pachymetry'),
    };

    // Mapper les données du formulaire vers le format API
    // Les noms de champs sont convertis (ex: od_sphere → od_s)
    const apiData = mapTechnicalFormToApi(formData);

    addTechnical(
      { id: numericExamId, data: apiData },
      {
        onSuccess: () => {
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
        },
      },
    );
  }, [addTechnical, form, numericExamId, signalerSaisie]);

  const handleSaveClinical = useCallback(async () => {
    if (
      !(await validerSection(
        form,
        ['plaintes', 'perimetry', 'od', 'og', 'conclusion'],
        signalerSaisie,
      ))
    )
      return;
    const data = {
      plaintes: form.getValues('plaintes'),
      perimetry: form.getValues('perimetry'),
      od: form.getValues('od'),
      og: form.getValues('og'),
      conclusion: form.getValues('conclusion'),
    };

    // Mapper les données du formulaire vers le format API
    const apiData = mapClinicalFormToApi(data);

    addClinical(
      { id: numericExamId, data: apiData },
      {
        onSuccess: (resultat) => {
          // The mutation already invalidates the exam detail query
          // (['exams', 'adult', id]); no manual refetch needed.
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
              resultat?.clinical_examen?.conclusion,
            ),
          }));
        },
      },
    );
  }, [addClinical, form, numericExamId, signalerSaisie]);

  const handleSaveSection = useCallback(
    (section: Section) => {
      // Un examen finalisé est en lecture seule : il doit être explicitement
      // rouvert avant toute modification (intégrité du dossier médical).
      if (examData?.is_completed) {
        return;
      }
      if (section === 'technical') {
        handleSaveTechnical();
      } else if (section === 'clinical' || section === 'conclusion') {
        handleSaveClinical();
      }
    },
    [handleSaveTechnical, handleSaveClinical, examData?.is_completed],
  );

  // Mesures exigées par le protocole et absentes, en attente d'un motif.
  const [mesuresManquantes, setMesuresManquantes] = useState<string[] | null>(
    null,
  );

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
      completeExam,
      numericExamId,
      patient.id,
      patient.hasDriver,
      patient.driverId,
      router,
    ],
  );

  const handleFinalizeExam = useCallback(() => finaliser(), [finaliser]);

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
