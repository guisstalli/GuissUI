import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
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
import type { ExamenChildDetailApi } from '@/features/exams/types/api-schemas';
import {
  childExamSchema,
  type ChildExamFormValues,
} from '@/features/exams/types/child-exam';
import {
  Section,
  TechnicalSubsection,
  ComplementarySubsection,
  SECTIONS_ALLOWED,
  TECHNICAL_SUBS,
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
import { conclusionAEnregistrer } from '@/features/exams/utils/conclusion-status';
import {
  mapBiomicroscopyAnteriorFormToApi,
  mapBiomicroscopyPosteriorFormToApi,
  mapConclusionFormToApi,
  mapOcularTensionFormToApi,
  mapPachymetryFormToApi,
  mapPerimetryFormToApi,
  mapPlaintesFormToApi,
  mapRefractionFormToApi,
  mapVisionBinoculaireFormToApi,
  mapVisualAcuityFormToApi,
} from '@/features/exams/utils/form-to-api-mappers';
import { validerSection } from '@/features/exams/utils/valider-section';
import {
  usePersistentLocalTabState,
  usePersistentTabState,
  useUrlParamMirror,
} from '@/hooks/use-persistent-tab-state';
import { useUser } from '@/lib/auth';

import { useDroitsSaisie } from './use-droits-saisie';
import {
  type ResultatEnregistrement,
  useSaisieExamen,
} from './use-saisie-examen';
import { useTerminerExamen } from './use-terminer-examen';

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
    defaultValue: 'antecedents',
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
      activeSection === 'complementary' &&
      COMPLEMENTARY_SUBS.includes(initialSub)
    ) {
      setComplementarySubsection(initialSub);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const {
    data: examData,
    isLoading: isLoadingExam,
    isError: isErrorExam,
    refetch: refetchExam,
  } = useChildExam({
    id: numericExamId,
    enabled: !isNewExam && numericExamId > 0,
  });

  const { mutateAsync: saveTechnical, isPending: isSavingTechnical } =
    useUpdateTechnicalData();
  const { mutateAsync: saveClinical, isPending: isSavingClinical } =
    useUpdateClinicalData();

  const isComplete = examData?.is_completed ?? false;

  const { mutateAsync: completeExam } = useCompleteChildExam();
  const { mutate: uncompleteExam, isPending: isUncompleting } =
    useUncompleteChildExam();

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
        correction: null,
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
        retino_focale_h: null,
        retino_focale_v: null,
        retino_axe: null,
        cyclo_focale_h: null,
        cyclo_focale_v: null,
        cyclo_axe: null,
        dp: null,
        cycloplegie: null,
        correction: null,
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
        eye_symptom: [],
        autre: null,
        diplopie: null,
        diplopie_type: null,
        strabisme: null,
        strabisme_type: null,
        nystagmus: null,
        nystagmus_eye: null,
        ptosis: null,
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
  });
  const { abandonner, blocModifie, enregistrer } = saisie;

  /** Dit QUEL champ corriger, au lieu d'un refus du serveur sans contexte. */
  const { addNotification } = useNotifications();

  const signalerSaisie = useCallback(
    (message: string) => {
      addNotification({ type: 'error', title: 'Saisie à corriger', message });
    },
    [addNotification],
  );

  const relecture = useDicteeRelecturePayload();
  const aRelire = Object.keys(relecture).length > 0;
  const { droits, connus } = useDroitsSaisie();
  const sansAdresseClinique = connus && !droits.clinique;

  const enregistrerConclusionRef = useRef(async () => false);
  const {
    enCours: isCompleting,
    mesuresManquantes,
    oublierMesuresManquantes,
    terminer,
  } = useTerminerExamen({
    completer: (mesuresNonFaites) =>
      completeExam({
        id: numericExamId,
        ...(mesuresNonFaites && { mesuresNonFaites }),
      }),
    conclusionAEnregistrer: () =>
      conclusionAEnregistrer({
        modifiee: blocModifie('conclusion'),
        enregistree: examData?.clinical_examen?.conclusion,
        role: user?.role,
      }),
    enregistrerConclusion: () => enregistrerConclusionRef.current(),
    abandonner,
  });

  /** Après un enregistrement : rien à écrire compte comme réussi. */
  const suivreEnregistrement = useCallback(
    (resultat: ResultatEnregistrement<ExamenChildDetailApi>): boolean => {
      if (resultat.statut === 'echec') return false;
      // Une mesure vient d'être écrite : la liste du refus n'est plus sûre.
      if (resultat.statut === 'enregistre') oublierMesuresManquantes();
      return true;
    },
    [oublierMesuresManquantes],
  );

  const handleSaveTechnical = useCallback(async (): Promise<boolean> => {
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
    return suivreEnregistrement(resultat);
  }, [
    enregistrer,
    saveTechnical,
    form,
    numericExamId,
    signalerSaisie,
    suivreEnregistrement,
  ]);

  const handleSaveClinical = useCallback(async (): Promise<boolean> => {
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
              vision_binoculaire: mapVisionBinoculaireFormToApi(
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
    // L'API n'enregistre « dicté non relu » que par l'adresse clinique, fermée
    // au technicien : ses mesures sont écrites, il passe à la suite.
    if (!suivreEnregistrement(technique) || !aRelire || sansAdresseClinique) {
      return technique.statut !== 'echec';
    }
    // On lui rend l'état qu'elle connaît : `false` y effacerait le volet clinique.
    const relecture = await enregistrer({
      blocs: [],
      forcer: true,
      envoyer: (_, version) =>
        saveClinical({
          id: numericExamId,
          version,
          data: {
            simplified_clinical_exam:
              examData?.simplified_clinical_exam ||
              Boolean(examData?.clinical_examen),
          },
        }),
    });
    return suivreEnregistrement(relecture);
  }, [
    aRelire,
    enregistrer,
    examData?.clinical_examen,
    examData?.simplified_clinical_exam,
    saveTechnical,
    saveClinical,
    form,
    numericExamId,
    sansAdresseClinique,
    signalerSaisie,
    suivreEnregistrement,
  ]);

  const handleSaveComplementary = useCallback(async (): Promise<boolean> => {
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
    return suivreEnregistrement(resultat);
  }, [
    aRelire,
    enregistrer,
    saveClinical,
    form,
    numericExamId,
    signalerSaisie,
    suivreEnregistrement,
  ]);

  /** Volet clinique d'un examen neuf, créé vide : les fichiers s'y rattachent. */
  const ouvrirClinique = useCallback(async (): Promise<number | null> => {
    const resultat = await enregistrer({
      blocs: [],
      forcer: true,
      envoyer: (_, version) =>
        saveClinical({
          id: numericExamId,
          version,
          data: { simplified_clinical_exam: true },
        }),
    });
    return resultat.statut === 'enregistre'
      ? (resultat.examen.clinical_examen?.id ?? null)
      : null;
  }, [enregistrer, numericExamId, saveClinical]);

  const handleSaveConclusion = useCallback(async (): Promise<boolean> => {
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
    return resultat.statut === 'enregistre';
  }, [enregistrer, saveClinical, form, numericExamId, signalerSaisie]);
  enregistrerConclusionRef.current = handleSaveConclusion;

  const isSaving = isSavingTechnical || isSavingClinical;

  return {
    activeSection,
    clinicalExamId,
    complementarySubsection,
    examData,
    examId,
    form,
    handleSaveClinical,
    handleSaveComplementary,
    handleSaveConclusion,
    handleSaveTechnical,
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
    ouvrirClinique,
    patient,
    saisie,
    setActiveSection,
    setComplementarySubsection,
    setTechnicalSubsection,
    technicalSubsection,
    terminer,
  };
}
