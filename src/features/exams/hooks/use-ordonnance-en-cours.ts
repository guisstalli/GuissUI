import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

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
  buildPrescriptionData,
  MODE_TO_TYPE,
  normalizeMedicaments,
  OrdonnanceFormSchema,
  type OrdonnanceFormValues,
  type OrdonnanceMode,
  type PrescriptionData,
} from '../utils/ordonnance-schema';

type Correction = NonNullable<PrescriptionData['correction_optique']>;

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

const depuisRefraction = (prefill: OrdonnancePrefill): PrescriptionData => ({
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
}: {
  type: TypeExamen;
  examId: number;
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

  const enregistrees = {
    medicamenteuse: findOrdonnance(liste.data, 'MEDICAMENTEUSE'),
    optique: findOrdonnance(liste.data, 'OPTIQUE'),
  };

  const ouvrir = async (mode: OrdonnanceMode) => {
    const volet = mode === 'optique' ? optique : medicaments;
    const enregistree = enregistrees[mode];
    if (enregistree) {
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
    setRepriseEnCours(true);
    setRepriseEchouee(false);
    try {
      const prefill = await queryClient.fetchQuery(
        getOrdonnancePrefillQueryOptions(type, examId),
      );
      volet.ouvrir(depuisRefraction(prefill), 'nouvelle');
    } catch {
      setRepriseEchouee(true);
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

  /** Rend faux si une ordonnance est incomplète ou refusée. */
  const enregistrer = async (): Promise<boolean> =>
    (await enregistrerVolet(medicaments)) && (await enregistrerVolet(optique));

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
    ouvrir,
    enregistrer,
  };
}

export type OrdonnanceEnCours = ReturnType<typeof useOrdonnanceEnCours>;
