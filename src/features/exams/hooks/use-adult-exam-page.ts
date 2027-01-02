import { zodResolver } from '@hookform/resolvers/zod';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useDicteeRelecturePayload } from '@/components/ui/dictation/use-dictee-relecture-payload';
import { useNotifications } from '@/components/ui/notifications';
import {
  type RetourSaisie,
  SAISIE_A_CORRIGER,
} from '@/components/ui/pied-ecran/pied-ecran';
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
import type { ExamenAdultDetailApi } from '@/features/exams/types/api-schemas';
import {
  defaultBiomicroscopyAnterior,
  defaultBiomicroscopyPosterior,
} from '@/features/exams/types/schemas';
import {
  BLOCS_ADULTE,
  BLOCS_TECHNIQUES,
  BLOCS_VOLET_CLINIQUE,
  blocsExamenAdulte,
  LIBELLES_BLOCS,
} from '@/features/exams/utils/blocs-examen';
import {
  mapTechnicalFormToApi,
  mapClinicalFormToApi,
} from '@/features/exams/utils/form-to-api-mappers';
import {
  extraireMesuresManquantes,
  type MesuresNonFaites,
} from '@/features/exams/utils/mesures-non-faites';
import { statutExamenAdulte } from '@/features/exams/utils/statut-sections';
import { afficherErreurs } from '@/features/exams/utils/valider-section';
import {
  usePersistentLocalTabState,
  usePersistentTabState,
  useUrlParamMirror,
} from '@/hooks/use-persistent-tab-state';
import { useUser } from '@/lib/auth';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { useSaisieExamen } from './use-saisie-examen';

const RIEN_ENREGISTRE: RetourSaisie = {
  ton: 'erreur',
  texte: "Rien n'a été enregistré.",
};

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
        porte_lunettes: null,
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
        correction: null,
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
      },
      ocularTension: { od: null, og: null },
      pachymetry: { od: null, og: null, cto_od: null, cto_og: null },
      plaintes: {
        eye_symptom: [],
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
    setSectionStatus(
      statutExamenAdulte(examData, attachmentsData?.length ?? 0),
    );
  }, [examData, attachmentsData]);

  // =====================================================================
  // Handlers
  // =====================================================================

  const { enregistrer } = saisie;
  const nombreFichiers = attachmentsData?.length ?? 0;
  const actualiserStatut = useCallback(
    (examen: ExamenAdultDetailApi) =>
      setSectionStatus(statutExamenAdulte(examen, nombreFichiers)),
    [nombreFichiers],
  );
  const relecture = useDicteeRelecturePayload();
  const aRelire = Object.keys(relecture).length > 0;

  const { addNotification } = useNotifications();

  // Ce que dit le bas de l'écran après un enregistrement.
  const [retour, setRetour] = useState<RetourSaisie | null>(null);
  // Blocs refusés à l'écran : rejugés à chaque frappe, jusqu'à ce qu'ils passent.
  const aRejugerRef = useRef<readonly string[]>([]);
  useEffect(() => {
    const abonnement = form.watch((_, { name }) => {
      if (!name || aRejugerRef.current.length === 0) return;
      void afficherErreurs(form, aRejugerRef.current).then((erreurs) => {
        if (erreurs.length > 0) return;
        aRejugerRef.current = [];
        setRetour(null);
      });
    });
    return () => abonnement.unsubscribe();
  }, [form]);

  /**
   * Enregistre un volet. L'écran ouvert doit être juste ; un bloc invalide
   * d'un AUTRE écran reste en saisie, et le message le nomme.
   */
  const enregistrerVolet = useCallback(
    async (
      { volet, ecran }: { volet: readonly string[]; ecran: readonly string[] },
      envoi: Omit<Parameters<typeof enregistrer>[0], 'blocs'>,
    ): Promise<boolean> => {
      const erreurs = await afficherErreurs(form, volet);
      const invalides = volet.filter((bloc) =>
        erreurs.some(({ chemin }) => chemin.startsWith(`${bloc}.`)),
      );
      const refuses = invalides.filter((bloc) => ecran.includes(bloc));
      aRejugerRef.current = refuses;
      if (refuses.length > 0) {
        setRetour(SAISIE_A_CORRIGER);
        return false;
      }
      const resultat = await enregistrer({
        ...envoi,
        blocs: volet.filter((bloc) => !invalides.includes(bloc)),
      });
      if (resultat.statut === 'echec') {
        setRetour(RIEN_ENREGISTRE);
        return false;
      }
      if (invalides.length > 0) {
        const noms = invalides.map((bloc) => LIBELLES_BLOCS[bloc]).join(', ');
        setRetour({ ton: 'avis', texte: `Reste à corriger : ${noms}.` });
      } else {
        setRetour(
          resultat.statut === 'enregistre'
            ? { ton: 'succes', texte: 'Enregistré' }
            : null,
        );
      }
      if (resultat.statut === 'enregistre') actualiserStatut(resultat.examen);
      return true;
    },
    [actualiserStatut, enregistrer, form],
  );

  const handleSaveTechnical = useCallback(
    (ecran: readonly string[] = BLOCS_TECHNIQUES): Promise<boolean> =>
      enregistrerVolet(
        { volet: BLOCS_TECHNIQUES, ecran },
        {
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
        },
      ),
    [addTechnical, enregistrerVolet, form, numericExamId],
  );

  const handleSaveClinical = useCallback(
    async (
      section: 'clinical' | 'conclusion',
      ecran: readonly string[] = section === 'conclusion'
        ? ['conclusion']
        : BLOCS_VOLET_CLINIQUE,
    ): Promise<boolean> =>
      enregistrerVolet(
        { volet: [...BLOCS_VOLET_CLINIQUE, 'conclusion'], ecran },
        {
          // Un médecin valide une conclusion préparée en l'enregistrant, même
          // sans la changer (PRE-8).
          toujours: section === 'conclusion' ? ['conclusion'] : [],
          forcer: aRelire,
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
        },
      ),
    [aRelire, addClinical, enregistrerVolet, form, numericExamId],
  );

  /**
   * Volet clinique d'un examen neuf, créé vide : les fichiers s'y rattachent.
   * Il passe par le même envoi que la saisie pour garder la version à jour.
   */
  const ouvrirClinique = useCallback(async (): Promise<number | null> => {
    const resultat = await enregistrer({
      blocs: [],
      forcer: true,
      envoyer: (_, version) =>
        addClinical({ id: numericExamId, version, data: {} }),
    });
    return resultat.statut === 'enregistre'
      ? (resultat.examen.clinical_examen?.id ?? null)
      : null;
  }, [addClinical, enregistrer, numericExamId]);

  const handleSaveSection = useCallback(
    async (
      section: Section,
      /** Blocs de l'écran ouvert ; tout le volet par défaut. */
      ecran?: readonly string[],
    ): Promise<boolean> => {
      // Un examen finalisé est en lecture seule : il doit être explicitement
      // rouvert avant toute modification (intégrité du dossier médical).
      if (examData?.is_completed) return false;
      if (section === 'technical') return handleSaveTechnical(ecran);
      if (section !== 'clinical' && section !== 'conclusion') return true;
      const reussi = await handleSaveClinical(section, ecran);
      if (section === 'conclusion') {
        addNotification(
          reussi
            ? { type: 'success', title: 'Conclusion enregistrée' }
            : { type: 'error', title: "La conclusion n'est pas enregistrée" },
        );
      }
      return reussi;
    },
    [
      addNotification,
      handleSaveTechnical,
      handleSaveClinical,
      examData?.is_completed,
    ],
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

  const isComplete = examData?.is_completed ?? false;
  const isSaving = isSavingTechnical || isSavingClinical;

  // =====================================================================
  // Loading & Error States
  // =====================================================================

  return {
    activeSection,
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
    ouvrirClinique,
    patient,
    retour,
    saisie,
    sectionStatus,
    setActiveSection,
    setClinicalSubsection,
    setMesuresManquantes,
    setRetour,
    setShowSaveDialog,
    setTechnicalSubsection,
    showSaveDialog,
    technicalSubsection,
  };
}
