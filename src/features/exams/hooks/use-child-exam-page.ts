import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';
import { useChildExam } from '@/features/exams/api/child/get-child-exams';
import {
  useUpdateTechnicalData,
  useUpdateClinicalData,
  useCompleteChildExam,
  useUncompleteChildExam,
} from '@/features/exams/api/child/mutations';
import {
  childExamSchema,
  type ChildExamFormValues,
} from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ClinicalSubsection,
  ComplementarySubsection,
  SectionStatus,
  SECTIONS_ALLOWED,
  TECHNICAL_SUBS,
  CLINICAL_SUBS,
  COMPLEMENTARY_SUBS,
} from '@/features/exams/types/child-exam-page';
import {
  defaultBiomicroscopyAnterior,
  defaultBiomicroscopyPosterior,
} from '@/features/exams/types/schemas';
import {
  mapBiomicroscopyAnteriorApiToForm,
  mapBiomicroscopyPosteriorApiToForm,
  mapClinicalCheckChildApiToForm,
  mapConclusionApiToForm,
  mapOcularTensionApiToForm,
  mapPachymetryApiToForm,
  mapPerimetryApiToForm,
  mapPlaintesApiToForm,
  mapRefractionApiToForm,
  mapVisualAcuityApiToForm,
  mapVisionBinoculaireApiToForm,
} from '@/features/exams/utils/api-to-form-mappers';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from '@/features/exams/utils/conclusion-status';
import { setSectionValues } from '@/features/exams/utils/form-hydration';
import {
  mapBiomicroscopyAnteriorFormToApi,
  mapBiomicroscopyPosteriorFormToApi,
  mapConclusionFormToApi,
  mapOcularTensionFormToApi,
  mapPachymetryFormToApi,
  mapPerimetryFormToApi,
  mapPlaintesFormToApi,
  mapRefractionFormToApi,
  mapVisualAcuityFormToApi,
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

export function useChildExamPage() {
  const params = useParams();
  const examId = params.id as string;
  const isNewExam = examId === 'new';
  const numericExamId = isNewExam ? 0 : Number(examId);

  // Persistance section + sous-sections au reload (URL pour la section + ?sub= ;
  // mémoire par section en localStorage).
  const examScope = `guiss.tab.exam.child.${examId}`;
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
      defaultValue: 'visionBinoculaire',
      allowed: CLINICAL_SUBS,
    });
  const clinicalSubsection = clinicalSubsectionRaw as ClinicalSubsection;
  const [complementarySubsectionRaw, setComplementarySubsection] =
    usePersistentLocalTabState({
      storageKey: `${examScope}.complementary.sub`,
      defaultValue: 'plaintes',
      allowed: COMPLEMENTARY_SUBS,
    });
  const complementarySubsection =
    complementarySubsectionRaw as ComplementarySubsection;

  // Reflète la sous-section active dans l'URL (?sub=) + restaure au montage.
  const activeSub =
    activeSection === 'technical'
      ? technicalSubsection
      : activeSection === 'clinical'
        ? clinicalSubsection
        : activeSection === 'complementary'
          ? complementarySubsection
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
    } else if (
      activeSection === 'complementary' &&
      COMPLEMENTARY_SUBS.includes(initialSub)
    ) {
      setComplementarySubsection(initialSub);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [sectionStatus, setSectionStatus] = useState<SectionStatus>({
    technical: false,
    clinical: false,
    complementary: false,
    conclusion: false,
  });

  const {
    data: examData,
    isLoading: isLoadingExam,
    isError: isErrorExam,
    refetch: refetchExam,
  } = useChildExam({
    id: numericExamId,
    enabled: !isNewExam && numericExamId > 0,
  });

  const [simplifiedClinicalExam, setSimplifiedClinicalExam] = useState(false);

  // Sync toggle from server data on load
  useEffect(() => {
    if (examData) {
      setSimplifiedClinicalExam(examData.simplified_clinical_exam ?? false);
    }
  }, [examData]);

  const { mutate: saveTechnical, isPending: isSavingTechnical } =
    useUpdateTechnicalData();
  const { mutate: saveClinical, isPending: isSavingClinical } =
    useUpdateClinicalData();

  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);
  const isComplete = examData?.is_completed ?? false;

  // Mesures exigées par le protocole et absentes, en attente d'un motif.
  const [mesuresManquantes, setMesuresManquantes] = useState<string[] | null>(
    null,
  );

  const { mutate: finalizeExam, isPending: isCompleting } =
    useCompleteChildExam({
      mutationConfig: {
        onSuccess: () => {
          setShowFinalizeDialog(false);
          setMesuresManquantes(null);
        },
      },
    });

  /** Mesures exigées sans motif : on ouvre le dialogue de motifs (sans écraser le traitement d'erreur du hook). */
  const ouvrirMotifsSiExiges = useMemo(
    () => ({
      onError: (erreur: unknown) => {
        const manquantes = extraireMesuresManquantes(erreur);
        if (manquantes) {
          setShowFinalizeDialog(false);
          setMesuresManquantes(manquantes);
        }
      },
    }),
    [],
  );

  const { mutate: uncompleteExam, isPending: isUncompleting } =
    useUncompleteChildExam();

  const handleFinalizeExam = useCallback(() => {
    if (numericExamId > 0)
      finalizeExam({ id: numericExamId }, ouvrirMotifsSiExiges);
  }, [finalizeExam, numericExamId, ouvrirMotifsSiExiges]);

  const handleFinalizeWithMotifs = useCallback(
    (motifs: MesuresNonFaites) => {
      if (numericExamId > 0)
        finalizeExam(
          { id: numericExamId, mesuresNonFaites: motifs },
          ouvrirMotifsSiExiges,
        );
    },
    [finalizeExam, numericExamId, ouvrirMotifsSiExiges],
  );

  const handleUncompleteExam = useCallback(() => {
    if (numericExamId > 0) uncompleteExam({ id: numericExamId });
  }, [uncompleteExam, numericExamId]);

  const clinicalExamId = examData?.clinical_examen?.id;

  const handleToggleSimplifiedClinicalExam = useCallback(
    (enabled: boolean) => {
      setSimplifiedClinicalExam(enabled);
      if (!enabled) {
        // Immediately persist the OFF state so the backend clears the ClinicalExamen
        saveClinical(
          { id: numericExamId, data: { simplified_clinical_exam: false } },
          {
            onSuccess: () => {
              refetchExam();
              setSectionStatus((prev) => ({
                ...prev,
                complementary: false,
                conclusion: false,
              }));
              setActiveSection('clinical');
            },
          },
        );
      }
    },
    [saveClinical, numericExamId, refetchExam, setActiveSection],
  );

  const patient = examData?.patient
    ? {
        id: examData.patient.id.toString(),
        firstName: examData.patient.name,
        lastName: examData.patient.last_name,
        age: examData.patient.age,
        sex: examData.patient.sex === 'H' ? 'Homme' : 'Femme',
        medicalRecordNumber: examData.patient.numero_identifiant,
      }
    : {
        id: '',
        firstName: '',
        lastName: '',
        age: 0,
        sex: '',
        medicalRecordNumber: '',
      };

  const form = useForm<ChildExamFormValues>({
    resolver: zodResolver(childExamSchema),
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
        correction: false,
        od_sphere_avec_correction: null,
        od_cylinder_avec_correction: null,
        od_axis_avec_correction: null,
        og_sphere_avec_correction: null,
        og_cylinder_avec_correction: null,
        og_axis_avec_correction: null,
        od_visual_acuity_avec_correction: null,
        og_visual_acuity_avec_correction: null,
        odg_visual_acuity_avec_correction: null,
      },
      ocularTension: { od: null, og: null },
      pachymetry: { od: null, og: null, cto_od: null, cto_og: null },
      visionBinoculaire: {
        hirschberg_type: null,
        hirschberg_detail: null,
        stereoscopy_lang: null,
        pupillary_reflex: null,
        pupillary_reflex_laterality: null,
        pupillary_reflex_detail: null,
        cover_test_vl_type: null,
        cover_test_vl_direction: null,
        cover_test_vp_type: null,
        cover_test_vp_direction: null,
      },
      clinicalCheck: {
        reflet_pupillaire: null,
        reflet_pupillaire_detail: null,
        fond_oeil: null,
        fo_detail: null,
      },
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
        // Voir la page adulte : rien n'est coché tant que la périmétrie n'a
        // pas été réalisée. Pré-cocher « Normal » affirmerait un résultat
        // clinique jamais constaté.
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

  useEffect(() => {
    if (examData) {
      const hasTechnical = !!(
        examData.visual_acuity ||
        examData.refraction ||
        examData.ocular_tension
      );
      const hasClinical = !!(
        examData.reflet_pupillaire ||
        examData.fo ||
        examData.vision_binoculaire
      );
      const hasComplementary = !!examData.clinical_examen;
      const hasConclusion =
        hasFilledConclusion(examData.clinical_examen?.conclusion) &&
        !conclusionEstAValider(examData.clinical_examen?.conclusion);

      setSectionStatus({
        technical: hasTechnical,
        clinical: hasClinical,
        complementary: hasComplementary,
        conclusion: hasConclusion,
      });

      if (examData.visual_acuity) {
        const v = mapVisualAcuityApiToForm(examData.visual_acuity);
        if (v) setSectionValues(form as never, 'visualAcuity', v);
      }
      if (examData.refraction) {
        const r = mapRefractionApiToForm(examData.refraction);
        if (r) setSectionValues(form as never, 'refraction', r);
      }
      if (examData.ocular_tension) {
        const t = mapOcularTensionApiToForm(examData.ocular_tension);
        if (t) setSectionValues(form as never, 'ocularTension', t);
        const pachy = mapPachymetryApiToForm(examData.pachymetry);
        if (pachy) setSectionValues(form as never, 'pachymetry', pachy);
      }
      if (examData.vision_binoculaire) {
        const vb = mapVisionBinoculaireApiToForm(examData.vision_binoculaire);
        if (vb) setSectionValues(form as never, 'visionBinoculaire', vb);
      }
      if (
        examData.reflet_pupillaire !== undefined ||
        examData.fo !== undefined
      ) {
        const cc = mapClinicalCheckChildApiToForm({
          reflet_pupillaire: examData.reflet_pupillaire,
          reflet_pupillaire_detail: examData.reflet_pupillaire_detail,
          fo: examData.fo,
          fo_detail: examData.fo_detail,
        });
        if (cc) setSectionValues(form as never, 'clinicalCheck', cc);
      }
      if (examData.clinical_examen) {
        const clin = examData.clinical_examen;
        const plaintes = mapPlaintesApiToForm(clin.plaintes);
        const perimetry = mapPerimetryApiToForm(clin.perimetry);
        const conclusion = mapConclusionApiToForm(clin.conclusion);
        if (plaintes) setSectionValues(form as never, 'plaintes', plaintes);
        if (perimetry) setSectionValues(form as never, 'perimetry', perimetry);
        if (conclusion)
          setSectionValues(form as never, 'conclusion', conclusion);
        if (clin.od) {
          const odA = mapBiomicroscopyAnteriorApiToForm(
            clin.od.bp_sg_anterieur,
          );
          const odP = mapBiomicroscopyPosteriorApiToForm(
            clin.od.bp_sg_posterieur,
          );
          if (odA) setSectionValues(form as never, 'od.bp_sg_anterieur', odA);
          if (odP) setSectionValues(form as never, 'od.bp_sg_posterieur', odP);
        }
        if (clin.og) {
          const ogA = mapBiomicroscopyAnteriorApiToForm(
            clin.og.bp_sg_anterieur,
          );
          const ogP = mapBiomicroscopyPosteriorApiToForm(
            clin.og.bp_sg_posterieur,
          );
          if (ogA) setSectionValues(form as never, 'og.bp_sg_anterieur', ogA);
          if (ogP) setSectionValues(form as never, 'og.bp_sg_posterieur', ogP);
        }
      }
    }
  }, [examData, form]);

  /** Dit QUEL champ corriger, au lieu d'un refus du serveur sans contexte. */
  const { addNotification } = useNotifications();

  const signalerSaisie = useCallback(
    (message: string) => {
      addNotification({ type: 'error', title: 'Saisie à corriger', message });
    },
    [addNotification],
  );

  const buildVisionBinoculairePayload = useCallback(
    (vb: ChildExamFormValues['visionBinoculaire']) => {
      const pupillaryReflex = vb.pupillary_reflex;
      const needsDetail = pupillaryReflex && pupillaryReflex !== 'rouge';
      const payload: Record<string, unknown> = {
        hirschberg_type: vb.hirschberg_type,
        hirschberg_detail: vb.hirschberg_detail,
        stereoscopie_lang_ii: vb.stereoscopy_lang,
        cover_vl_type: vb.cover_test_vl_type,
        cover_vl_direction: vb.cover_test_vl_direction,
        cover_vp_type: vb.cover_test_vp_type,
        cover_vp_direction: vb.cover_test_vp_direction,
      };
      if (pupillaryReflex) {
        payload.reflet_pupillaire = pupillaryReflex;
        if (needsDetail) {
          // La précision était envoyée à null alors que le serveur l'exige
          // pour tout reflet anormal : l'enregistrement échouait à coup sûr.
          payload.reflet_pupillaire_detail = vb.pupillary_reflex_detail;
          payload.reflet_lateralite = vb.pupillary_reflex_laterality;
        }
      }
      return payload;
    },
    [],
  );

  const handleSaveTechnical = useCallback(async () => {
    // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
    // sans valider (Sentry GUISSAPI-17/-N, prod 17/09/2026).
    if (
      !(await validerSection(
        form,
        ['visualAcuity', 'refraction', 'ocularTension', 'pachymetry'],
        signalerSaisie,
      ))
    )
      return;
    const values = form.getValues();
    saveTechnical(
      {
        id: numericExamId,
        data: {
          visual_acuity: mapVisualAcuityFormToApi(values.visualAcuity),
          refraction: mapRefractionFormToApi(values.refraction),
          ocular_tension: mapOcularTensionFormToApi(values.ocularTension),
          pachymetry: mapPachymetryFormToApi(values.pachymetry),
        },
      },
      {
        onSuccess: () => {
          refetchExam();
          setSectionStatus((prev) => ({ ...prev, technical: true }));
        },
      },
    );
  }, [saveTechnical, form, numericExamId, refetchExam, signalerSaisie]);

  const handleSaveClinical = useCallback(async () => {
    // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
    // sans valider (Sentry GUISSAPI-17/-N, prod 17/09/2026).
    if (
      !(await validerSection(
        form,
        ['visionBinoculaire', 'clinicalCheck'],
        signalerSaisie,
      ))
    )
      return;
    const values = form.getValues();
    // Save VB + reflet/FO fields to technical endpoint, simplified flag to clinical endpoint
    saveTechnical(
      {
        id: numericExamId,
        data: {
          vision_binoculaire: buildVisionBinoculairePayload(
            values.visionBinoculaire,
          ),
          reflet_pupillaire: values.clinicalCheck.reflet_pupillaire,
          reflet_pupillaire_detail:
            values.clinicalCheck.reflet_pupillaire_detail,
          fo: values.clinicalCheck.fond_oeil,
          fo_detail: values.clinicalCheck.fo_detail,
        },
      },
      {
        onSuccess: () => {
          saveClinical(
            {
              id: numericExamId,
              data: {
                simplified_clinical_exam: simplifiedClinicalExam,
              },
            },
            {
              onSuccess: () => {
                refetchExam();
                setSectionStatus((prev) => ({ ...prev, clinical: true }));
              },
            },
          );
        },
      },
    );
  }, [
    saveTechnical,
    saveClinical,
    form,
    numericExamId,
    simplifiedClinicalExam,
    buildVisionBinoculairePayload,
    refetchExam,
    signalerSaisie,
  ]);

  const handleSaveComplementary = useCallback(async () => {
    // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
    // sans valider (Sentry GUISSAPI-17/-N, prod 17/09/2026).
    if (
      !(await validerSection(
        form,
        ['plaintes', 'perimetry', 'od', 'og'],
        signalerSaisie,
      ))
    )
      return;
    const values = form.getValues();
    saveClinical(
      {
        id: numericExamId,
        data: {
          simplified_clinical_exam: true,
          plaintes: mapPlaintesFormToApi(values.plaintes),
          perimetry: mapPerimetryFormToApi(values.perimetry),
          biomicro_ant_od: mapBiomicroscopyAnteriorFormToApi(
            values.od.bp_sg_anterieur,
          ),
          biomicro_post_od: mapBiomicroscopyPosteriorFormToApi(
            values.od.bp_sg_posterieur,
          ),
          biomicro_ant_og: mapBiomicroscopyAnteriorFormToApi(
            values.og.bp_sg_anterieur,
          ),
          biomicro_post_og: mapBiomicroscopyPosteriorFormToApi(
            values.og.bp_sg_posterieur,
          ),
        },
      },
      {
        onSuccess: () => {
          refetchExam();
          setSectionStatus((prev) => ({ ...prev, complementary: true }));
        },
      },
    );
  }, [saveClinical, form, numericExamId, refetchExam, signalerSaisie]);

  const handleSaveConclusion = useCallback(async () => {
    // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
    // sans valider (Sentry GUISSAPI-17/-N, prod 17/09/2026).
    if (!(await validerSection(form, ['conclusion'], signalerSaisie))) return;
    const values = form.getValues();
    saveClinical(
      {
        id: numericExamId,
        data: {
          simplified_clinical_exam: true,
          conclusion: mapConclusionFormToApi(values.conclusion),
        },
      },
      {
        onSuccess: (resultat) => {
          refetchExam();
          // Une conclusion à valider n'est pas « faite » (PRE-8).
          setSectionStatus((prev) => ({
            ...prev,
            conclusion: !conclusionEstAValider(
              resultat?.clinical_examen?.conclusion,
            ),
          }));
          setShowSaveDialog(false);
        },
      },
    );
  }, [saveClinical, form, numericExamId, refetchExam, signalerSaisie]);

  const isSaving = isSavingTechnical || isSavingClinical;

  return {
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
  };
}
