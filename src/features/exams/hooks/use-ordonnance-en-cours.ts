import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

import { getAdultExamQueryOptions } from '../api/adult/get-adult-exams';
import { getChildExamQueryOptions } from '../api/child/get-child-exams';
import {
  getOrdonnancePrefillQueryOptions,
  type OrdonnancePrefill,
} from '../api/ordonnance-prefill';
import {
  findOrdonnance,
  useEnregistrerOrdonnance,
  useExamOrdonnances,
} from '../api/ordonnances';
import type { TypeExamen } from '../api/valider-conclusion';
import {
  type Correction,
  correctionPrescrite,
  valeursCorrection,
} from '../utils/correction-ordonnance';
import { type ExamenDetailApi, techniqueDe } from '../utils/mesures-du-jour';
import {
  buildPrescriptionData,
  MODE_TO_TYPE,
  normalizeMedicaments,
  OrdonnanceFormSchema,
  type OrdonnanceFormValues,
  type OrdonnanceMode,
  type PrescriptionData,
} from '../utils/ordonnance-schema';

import { useSuiviRefraction } from './use-suivi-refraction';

const oeil = (valeurs?: {
  sphere?: number | null;
  cylindre?: number | null;
  axe?: number | null;
}) => ({
  sphere: valeurs?.sphere ?? null,
  cylindre: valeurs?.cylindre ?? null,
  axe: valeurs?.axe ?? null,
});

/** Toutes les clés sont présentes : c'est ce qui permet de voir une modification. */
function valeursFormulaire(
  mode: OrdonnanceMode,
  donnees: PrescriptionData = {},
): OrdonnanceFormValues {
  const correction: Correction = donnees.correction_optique ?? {};
  return {
    type_ordonnance: MODE_TO_TYPE[mode],
    correction_prescrit: mode === 'optique',
    od: oeil(correction.od),
    og: oeil(correction.og),
    addition_od: correction.addition_od ?? null,
    addition_og: correction.addition_og ?? null,
    dp: correction.dp ?? null,
    medicaments: normalizeMedicaments(donnees.medicaments),
    notes_generales: donnees.notes_generales ?? '',
    prochain_rdv: donnees.prochain_rdv ?? '',
  };
}

/** Sans prescription : la réfraction mesurée, dite telle à l'écran. */
const depuisMesure = (prefill: OrdonnancePrefill): PrescriptionData => ({
  correction_optique: {
    od: prefill.od,
    og: prefill.og,
    addition_od: prefill.addition_od,
    addition_og: prefill.addition_og,
    dp: prefill.dp ?? prefill.dp_loin,
  },
});

/** Premiers messages d'erreur, pour dire quoi corriger. */
function messagesErreur(erreurs: unknown): string[] {
  if (typeof erreurs !== 'object' || erreurs === null) return [];
  return Object.entries(erreurs).flatMap(([cle, valeur]) => {
    // `ref` mène au DOM, et du DOM à toute la page.
    if (cle === 'ref' || cle === 'type') return [];
    if (cle === 'message') return typeof valeur === 'string' ? [valeur] : [];
    return messagesErreur(valeur);
  });
}

function useVolet(mode: OrdonnanceMode) {
  const form = useForm<OrdonnanceFormValues>({
    resolver: zodResolver(OrdonnanceFormSchema),
    defaultValues: valeursFormulaire(mode),
  });
  const medicaments = useFieldArray({
    control: form.control,
    name: 'medicaments',
  });
  const [ouvert, setOuvert] = useState(false);
  // Lu juste après un enregistrement, avant le rendu suivant : d'où la ref.
  const ouvertRef = useRef(false);
  const departRef = useRef('');

  const ouvrir = useCallback(
    (
      donnees: PrescriptionData | undefined,
      origine: 'serveur' | 'nouvelle',
    ) => {
      // Ce qui est repris de la réfraction compte comme à enregistrer.
      departRef.current = JSON.stringify(
        valeursFormulaire(mode, origine === 'serveur' ? donnees : undefined),
      );
      form.reset(valeursFormulaire(mode, donnees));
      ouvertRef.current = true;
      setOuvert(true);
    },
    [form, mode],
  );

  const fermer = useCallback(() => {
    ouvertRef.current = false;
    setOuvert(false);
  }, []);

  const aEnregistrer = useCallback(
    () =>
      ouvertRef.current &&
      JSON.stringify(form.getValues()) !== departRef.current,
    [form],
  );

  return { mode, form, medicaments, ouvert, ouvrir, fermer, aEnregistrer };
}

export type VoletOrdonnance = ReturnType<typeof useVolet>;

/**
 * Ordonnance écrite pendant la conclusion : lunettes et médicaments, deux
 * documents pour l'API. Rien ne part avant `enregistrer`, appelé par « Terminer
 * l'examen » ; seul un volet rempli ou modifié est envoyé.
 */
export function useOrdonnanceEnCours({
  type,
  examId,
  examen,
}: {
  type: TypeExamen;
  examId: number;
  examen: ExamenDetailApi | undefined;
}) {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  // P17 : le technicien ne voit aucune ordonnance, donc ne la demande pas.
  const { data: droits } = useMyCapabilities();
  const lit =
    droits !== undefined &&
    (hasCapability(droits, CAPABILITY.EXAMS_CONCLUSION_WRITE) ||
      !hasCapability(droits, CAPABILITY.EXAMS_TECHNICAL_WRITE));
  const liste = useExamOrdonnances(type, examId, lit);
  const { mutateAsync } = useEnregistrerOrdonnance();

  const medicaments = useVolet('medicamenteuse');
  const optique = useVolet('optique');
  const [repriseEnCours, setRepriseEnCours] = useState(false);
  const [repriseEchouee, setRepriseEchouee] = useState(false);

  const refraction = examen && techniqueDe(type, examen)?.refraction;
  const suivi = useSuiviRefraction(optique.form);
  const { suivre } = suivi;
  useEffect(() => void suivre(refraction), [refraction, suivre]);

  const enregistrees = {
    medicamenteuse: findOrdonnance(liste.data, 'MEDICAMENTEUSE'),
    optique: findOrdonnance(liste.data, 'OPTIQUE'),
  };

  const ouvrir = async (mode: OrdonnanceMode) => {
    const volet = mode === 'optique' ? optique : medicaments;
    const enregistree = enregistrees[mode];
    if (enregistree) {
      if (mode === 'optique') suivi.commencer(refraction);
      volet.ouvrir(
        (enregistree.prescription_data as PrescriptionData | null) ?? undefined,
        'serveur',
      );
      return;
    }
    if (mode === 'medicamenteuse') {
      volet.ouvrir(undefined, 'nouvelle');
      return;
    }
    setRepriseEchouee(false);
    const prescrite = correctionPrescrite(refraction);
    if (prescrite) {
      suivi.commencer(refraction);
      volet.ouvrir({ correction_optique: prescrite }, 'nouvelle');
      return;
    }
    setRepriseEnCours(true);
    try {
      const prefill = await queryClient.fetchQuery(
        getOrdonnancePrefillQueryOptions(type, examId),
      );
      const mesuree = depuisMesure(prefill);
      suivi.commencer(
        refraction,
        valeursCorrection(mesuree.correction_optique),
      );
      volet.ouvrir(mesuree, 'nouvelle');
    } catch {
      setRepriseEchouee(true);
      suivi.commencer(refraction, valeursCorrection(null));
      volet.ouvrir(undefined, 'nouvelle');
    } finally {
      setRepriseEnCours(false);
    }
  };

  const enregistrerVolet = async (volet: VoletOrdonnance) => {
    if (!volet.aEnregistrer()) return true;
    let erreurs: unknown;
    let valeurs: OrdonnanceFormValues | undefined;
    await volet.form.handleSubmit(
      (lues) => {
        valeurs = lues;
      },
      (refus) => {
        erreurs = refus;
      },
    )();
    if (!valeurs) {
      addNotification({
        type: 'error',
        title: 'Ordonnance à compléter',
        message: [...new Set(messagesErreur(erreurs))].slice(0, 4).join(' · '),
      });
      return false;
    }
    try {
      await mutateAsync({
        type,
        examId,
        typeOrdonnance: MODE_TO_TYPE[volet.mode],
        prescriptionData: buildPrescriptionData(valeurs, volet.mode),
      });
    } catch {
      return false; // Dit par la mutation.
    }
    volet.fermer();
    return true;
  };

  /**
   * Avant d'envoyer des lunettes, relit la réfraction enregistrée : la page peut
   * avoir un temps de retard sur elle. Rend faux s'il reste à voir ou à choisir.
   */
  const lunettesAJour = async (): Promise<boolean> => {
    if (!optique.aEnregistrer()) return true;
    let relu: ExamenDetailApi;
    try {
      relu = await (type === 'adulte'
        ? queryClient.fetchQuery({
            ...getAdultExamQueryOptions(examId),
            staleTime: 0,
          })
        : queryClient.fetchQuery({
            ...getChildExamQueryOptions(examId),
            staleTime: 0,
          }));
    } catch {
      addNotification({
        type: 'error',
        title: 'Ordonnance non envoyée',
        message:
          "La réfraction n'a pas pu être relue avant l'envoi. Votre saisie est conservée : réessayez.",
      });
      return false;
    }
    const nouveau = suivre(techniqueDe(type, relu)?.refraction);
    if (!nouveau && !suivi.choixAttendu()) return true;
    addNotification({
      type: 'warning',
      title: 'Réfraction modifiée',
      message:
        "L'ordonnance n'est pas partie. Vérifiez les lunettes, puis terminez de nouveau.",
    });
    return false;
  };

  /** Rend faux si une ordonnance est incomplète, à revoir ou refusée. */
  const enregistrer = async (): Promise<boolean> =>
    (await lunettesAJour()) &&
    (await enregistrerVolet(medicaments)) &&
    (await enregistrerVolet(optique));

  useGardeNavigation(
    () => medicaments.aEnregistrer() || optique.aEnregistrer(),
  );

  return {
    liste,
    enregistrees,
    medicaments,
    optique,
    repriseEnCours,
    repriseEchouee,
    suivi,
    /** Correction prescrite à la réfraction enregistrée ; `null` sans elle. */
    prescrite: correctionPrescrite(refraction),
    ouvrir,
    enregistrer,
  };
}

export type OrdonnanceEnCours = ReturnType<typeof useOrdonnanceEnCours>;
