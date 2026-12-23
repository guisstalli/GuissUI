import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useDicteeRelecturePayload } from '@/components/ui/dictation/use-dictee-relecture-payload';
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
  BLOCS_CLINIQUES_ENFANT,
  BLOCS_ENFANT,
  BLOCS_TECHNIQUES,
  BLOCS_VOLET_CLINIQUE,
  blocsExamenEnfant,
} from '@/features/exams/utils/blocs-examen';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from '@/features/exams/utils/conclusion-status';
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
import { useUser } from '@/lib/auth';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { useSaisieExamen } from './use-saisie-examen';

/** Volet clinique allégé : affiché, et enregistré, seulement s'il est activé. */
const BLOCS_VOLET_ALLEGE: readonly string[] = [
  ...BLOCS_VOLET_CLINIQUE,
  'conclusion',
];

const FINALISER_SANS_ENREGISTRER = {
  titre: 'Finaliser sans enregistrer ?',
  description:
    'Des modifications de cet examen ne sont pas enregistrées. Si vous finalisez maintenant, elles seront perdues.',
  libelleConfirmer: 'Finaliser sans enregistrer',
  quitte: false,
  efface: true,
};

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

  // Le bouton suit le serveur, sauf s'il vient d'être changé ici sans être
  // encore enregistré. Des refs : un envoi en file doit lire l'état du moment.
  const simplifieRef = useRef(false);
  const simplifieServeurRef = useRef(false);
  const changerSimplifie = useCallback((actif: boolean) => {
    simplifieRef.current = actif;
    setSimplifiedClinicalExam(actif);
  }, []);
  const suivreSimplifie = useCallback(
    (examen: { simplified_clinical_exam?: boolean | null }) => {
      const serveur = examen.simplified_clinical_exam ?? false;
      if (simplifieRef.current === simplifieServeurRef.current) {
        changerSimplifie(serveur);
      }
      simplifieServeurRef.current = serveur;
    },
    [changerSimplifie],
  );

  const { mutateAsync: saveTechnical, isPending: isSavingTechnical } =
    useUpdateTechnicalData();
  const { mutateAsync: saveClinical, isPending: isSavingClinical } =
    useUpdateClinicalData();

  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);
  const isComplete = examData?.is_completed ?? false;

  // Mesures exigées par le protocole et absentes, en attente d'un motif.
  const [mesuresManquantes, setMesuresManquantes] = useState<string[] | null>(
    null,
  );

  const abandonnerRef = useRef<() => void>(() => {});
  const { mutate: finalizeExam, isPending: isCompleting } =
    useCompleteChildExam({
      mutationConfig: {
        onSuccess: () => {
          setShowFinalizeDialog(false);
          setMesuresManquantes(null);
          // Enregistré, ou abandon confirmé juste avant.
          abandonnerRef.current();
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
    if (numericExamId <= 0) return;
    setShowFinalizeDialog(false);
    useGardeNavigationStore
      .getState()
      .demanderAvant(
        () => finalizeExam({ id: numericExamId }, ouvrirMotifsSiExiges),
        FINALISER_SANS_ENREGISTRER,
      );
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

  // Chargement et rechargement du formulaire : la saisie en cours est gardée.
  const { user } = useUser();
  const saisie = useSaisieExamen({
    form,
    type: 'enfant',
    examenId: numericExamId,
    utilisateurId: user?.id,
    blocs: BLOCS_ENFANT,
    lireBlocs: blocsExamenEnfant,
    examen: examData,
    relire: refetchExam,
    surExamen: suivreSimplifie,
    blocVisible: (bloc) =>
      simplifieRef.current || !BLOCS_VOLET_ALLEGE.includes(bloc),
    autreModification: () =>
      simplifieRef.current !== simplifieServeurRef.current,
  });
  const { abandonner, enregistrer, reprendreBrouillon } = saisie;
  useEffect(() => {
    abandonnerRef.current = () => {
      changerSimplifie(simplifieServeurRef.current);
      abandonner();
    };
  }, [abandonner, changerSimplifie]);

  /** Un brouillon du volet allégé n'est visible que si ce volet est activé. */
  const reprendreBrouillonEnfant = useCallback(() => {
    const repris = reprendreBrouillon();
    if (repris.some((bloc) => BLOCS_VOLET_ALLEGE.includes(bloc))) {
      changerSimplifie(true);
    }
    return repris;
  }, [reprendreBrouillon, changerSimplifie]);

  // Statut des sections, d'après ce que le serveur a enregistré.
  useEffect(() => {
    if (!examData) return;
    setSectionStatus({
      technical: !!(
        examData.visual_acuity ||
        examData.refraction ||
        examData.ocular_tension
      ),
      clinical: !!(
        examData.reflet_pupillaire ||
        examData.fo ||
        examData.vision_binoculaire
      ),
      complementary: !!examData.clinical_examen,
      conclusion:
        hasFilledConclusion(examData.clinical_examen?.conclusion) &&
        !conclusionEstAValider(examData.clinical_examen?.conclusion),
    });
  }, [examData]);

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

  const signalerRien = useCallback(() => {
    addNotification({
      type: 'info',
      title: 'Aucune modification à enregistrer',
      message: 'Cette section est identique à ce qui est déjà enregistré.',
    });
  }, [addNotification]);

  const relecture = useDicteeRelecturePayload();
  const aRelire = Object.keys(relecture).length > 0;

  const handleToggleSimplifiedClinicalExam = useCallback(
    async (enabled: boolean) => {
      changerSimplifie(enabled);
      if (enabled) return;
      // Immediately persist the OFF state so the backend clears the ClinicalExamen
      const resultat = await enregistrer({
        blocs: [],
        forcer: true,
        efface: BLOCS_VOLET_ALLEGE,
        envoyer: (_, version) =>
          saveClinical({
            id: numericExamId,
            version,
            data: { simplified_clinical_exam: false },
          }),
      });
      if (resultat.statut !== 'enregistre') {
        // Rien n'a été effacé : le bouton ne doit pas dire le contraire.
        changerSimplifie(simplifieServeurRef.current);
        return;
      }
      setSectionStatus((prev) => ({
        ...prev,
        complementary: false,
        conclusion: false,
      }));
      setActiveSection('clinical');
    },
    [
      changerSimplifie,
      enregistrer,
      numericExamId,
      saveClinical,
      setActiveSection,
    ],
  );

  const handleSaveTechnical = useCallback(async () => {
    const resultat = await enregistrer({
      blocs: BLOCS_TECHNIQUES,
      // Les regles du formulaire ne s'executaient jamais : `getValues()` lit
      // sans valider (Sentry GUISSAPI-17/-N, prod 17/09/2026).
      valider: () =>
        validerSection(
          form,
          ['visualAcuity', 'refraction', 'ocularTension', 'pachymetry'],
          signalerSaisie,
        ),
      envoyer: (aEnvoyer, version) => {
        const values = form.getValues();
        return saveTechnical({
          id: numericExamId,
          version,
          data: {
            ...(aEnvoyer.has('visualAcuity') && {
              visual_acuity: mapVisualAcuityFormToApi(values.visualAcuity),
            }),
            ...(aEnvoyer.has('refraction') && {
              refraction: mapRefractionFormToApi(values.refraction),
            }),
            ...(aEnvoyer.has('ocularTension') && {
              ocular_tension: mapOcularTensionFormToApi(values.ocularTension),
            }),
            ...(aEnvoyer.has('pachymetry') && {
              pachymetry: mapPachymetryFormToApi(values.pachymetry),
            }),
          },
        });
      },
    });
    if (resultat.statut === 'rien') signalerRien();
    if (resultat.statut !== 'enregistre') return;
    setSectionStatus((prev) => ({ ...prev, technical: true }));
  }, [
    enregistrer,
    saveTechnical,
    form,
    numericExamId,
    signalerRien,
    signalerSaisie,
  ]);

  const handleSaveClinical = useCallback(async () => {
    // VB + reflet/FO go to the technical endpoint, the simplified flag to the clinical one.
    const technique = await enregistrer({
      blocs: BLOCS_CLINIQUES_ENFANT,
      valider: () =>
        validerSection(
          form,
          ['visionBinoculaire', 'clinicalCheck'],
          signalerSaisie,
        ),
      envoyer: (aEnvoyer, version) => {
        const values = form.getValues();
        return saveTechnical({
          id: numericExamId,
          version,
          data: {
            ...(aEnvoyer.has('visionBinoculaire') && {
              vision_binoculaire: buildVisionBinoculairePayload(
                values.visionBinoculaire,
              ),
            }),
            ...(aEnvoyer.has('clinicalCheck') && {
              reflet_pupillaire: values.clinicalCheck.reflet_pupillaire,
              reflet_pupillaire_detail:
                values.clinicalCheck.reflet_pupillaire_detail,
              fo: values.clinicalCheck.fond_oeil,
              fo_detail: values.clinicalCheck.fo_detail,
            }),
          },
        });
      },
    });
    if (technique.statut === 'echec') return;

    const clinique = await enregistrer({
      blocs: [],
      // Une ancienne API (sans version) reçoit toujours les deux appels.
      forcer:
        aRelire ||
        simplifieRef.current !== simplifieServeurRef.current ||
        (technique.statut === 'enregistre' &&
          technique.examen.version === undefined),
      envoyer: (_, version) =>
        saveClinical({
          id: numericExamId,
          version,
          data: { simplified_clinical_exam: simplifieRef.current },
        }),
    });
    if (clinique.statut === 'echec') return;
    if (technique.statut === 'rien' && clinique.statut === 'rien') {
      signalerRien();
      return;
    }
    setSectionStatus((prev) => ({ ...prev, clinical: true }));
  }, [
    aRelire,
    enregistrer,
    saveTechnical,
    saveClinical,
    form,
    numericExamId,
    buildVisionBinoculairePayload,
    signalerRien,
    signalerSaisie,
  ]);

  const handleSaveComplementary = useCallback(async () => {
    const resultat = await enregistrer({
      blocs: BLOCS_VOLET_CLINIQUE,
      forcer: aRelire,
      valider: () =>
        validerSection(
          form,
          ['plaintes', 'perimetry', 'od', 'og'],
          signalerSaisie,
        ),
      envoyer: (aEnvoyer, version) => {
        const values = form.getValues();
        return saveClinical({
          id: numericExamId,
          version,
          data: {
            simplified_clinical_exam: true,
            ...(aEnvoyer.has('plaintes') && {
              plaintes: mapPlaintesFormToApi(values.plaintes),
            }),
            ...(aEnvoyer.has('perimetry') && {
              perimetry: mapPerimetryFormToApi(values.perimetry),
            }),
            ...(aEnvoyer.has('od.bp_sg_anterieur') && {
              biomicro_ant_od: mapBiomicroscopyAnteriorFormToApi(
                values.od.bp_sg_anterieur,
              ),
            }),
            ...(aEnvoyer.has('od.bp_sg_posterieur') && {
              biomicro_post_od: mapBiomicroscopyPosteriorFormToApi(
                values.od.bp_sg_posterieur,
              ),
            }),
            ...(aEnvoyer.has('og.bp_sg_anterieur') && {
              biomicro_ant_og: mapBiomicroscopyAnteriorFormToApi(
                values.og.bp_sg_anterieur,
              ),
            }),
            ...(aEnvoyer.has('og.bp_sg_posterieur') && {
              biomicro_post_og: mapBiomicroscopyPosteriorFormToApi(
                values.og.bp_sg_posterieur,
              ),
            }),
          },
        });
      },
    });
    if (resultat.statut === 'rien') signalerRien();
    if (resultat.statut !== 'enregistre') return;
    setSectionStatus((prev) => ({ ...prev, complementary: true }));
  }, [
    aRelire,
    enregistrer,
    saveClinical,
    form,
    numericExamId,
    signalerRien,
    signalerSaisie,
  ]);

  const handleSaveConclusion = useCallback(async () => {
    const resultat = await enregistrer({
      blocs: ['conclusion'],
      // Un médecin valide une conclusion préparée en l'enregistrant, même sans
      // la changer (PRE-8).
      toujours: ['conclusion'],
      valider: () => validerSection(form, ['conclusion'], signalerSaisie),
      envoyer: (_, version) =>
        saveClinical({
          id: numericExamId,
          version,
          data: {
            simplified_clinical_exam: true,
            conclusion: mapConclusionFormToApi(form.getValues('conclusion')),
          },
        }),
    });
    if (resultat.statut !== 'enregistre') return;
    // Une conclusion à valider n'est pas « faite » (PRE-8).
    setSectionStatus((prev) => ({
      ...prev,
      conclusion: !conclusionEstAValider(
        resultat.examen.clinical_examen?.conclusion,
      ),
    }));
    setShowSaveDialog(false);
  }, [enregistrer, saveClinical, form, numericExamId, signalerSaisie]);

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
    saisie: { ...saisie, reprendreBrouillon: reprendreBrouillonEnfant },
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
