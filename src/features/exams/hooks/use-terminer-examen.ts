import { useCallback, useRef, useState } from 'react';

import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import {
  extraireMesuresManquantes,
  type MesuresNonFaites,
} from '../utils/mesures-non-faites';

const TERMINER_SANS_ENREGISTRER = {
  titre: 'Terminer sans enregistrer ?',
  description:
    "D'autres modifications de cet examen ne sont pas enregistrées. Si vous terminez maintenant, elles seront perdues.",
  libelleConfirmer: 'Terminer sans enregistrer',
  quitte: false,
  efface: true,
};

interface OptionsTerminer {
  /** POST …/complete/. Rejette si l'API refuse. */
  completer: (motifs?: MesuresNonFaites) => Promise<unknown>;
  /** Vrai si la conclusion doit partir avant la fin (modifiée, ou à valider). */
  conclusionAEnregistrer: () => boolean;
  /** Rend faux si la conclusion n'a pas pu être enregistrée. */
  enregistrerConclusion: () => Promise<boolean>;
  /** Remet le formulaire à l'état du serveur et efface le brouillon. */
  abandonner: () => void;
}

export interface DemandeTerminer {
  motifs?: MesuresNonFaites;
  /** Ordonnance en cours : enregistrée après la conclusion, avant la fin. */
  enregistrerOrdonnances?: () => Promise<boolean>;
}

/**
 * « Terminer l'examen » en un geste : conclusion, ordonnance, puis fin. Chaque
 * étape attend la précédente et un échec arrête tout : un examen n'est jamais
 * terminé en laissant derrière lui une saisie refusée.
 */
export function useTerminerExamen(options: OptionsTerminer) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const [mesuresManquantes, setMesuresManquantes] = useState<string[] | null>(
    null,
  );
  const [enCours, setEnCours] = useState(false);
  const enCoursRef = useRef(false);

  const occuper = useCallback(async (action: () => Promise<void>) => {
    if (enCoursRef.current) return;
    enCoursRef.current = true;
    setEnCours(true);
    try {
      await action();
    } finally {
      enCoursRef.current = false;
      setEnCours(false);
    }
  }, []);

  const terminer = useCallback(
    ({ motifs, enregistrerOrdonnances }: DemandeTerminer = {}) =>
      occuper(async () => {
        const { conclusionAEnregistrer, enregistrerConclusion } =
          optionsRef.current;
        if (conclusionAEnregistrer() && !(await enregistrerConclusion())) {
          return;
        }
        if (enregistrerOrdonnances && !(await enregistrerOrdonnances())) return;

        const completer = async () => {
          try {
            await optionsRef.current.completer(motifs);
            setMesuresManquantes(null);
            // Enregistré, ou abandon confirmé juste avant.
            optionsRef.current.abandonner();
          } catch (erreur) {
            // Les autres refus sont déjà affichés par la mutation.
            const manquantes = extraireMesuresManquantes(erreur);
            if (manquantes) setMesuresManquantes(manquantes);
          }
        };
        const garde = useGardeNavigationStore.getState();
        if (!garde.resteUneSaisie() && !garde.brouillonEnAttente) {
          await completer();
          return;
        }
        // La réponse peut ne jamais venir : le bouton ne reste pas occupé.
        garde.demanderAvant(
          () => void occuper(completer),
          TERMINER_SANS_ENREGISTRER,
        );
      }),
    [occuper],
  );

  /** Une mesure vient d'être enregistrée : la liste du refus n'est plus sûre. */
  const oublierMesuresManquantes = useCallback(
    () => setMesuresManquantes(null),
    [],
  );

  return { enCours, mesuresManquantes, oublierMesuresManquantes, terminer };
}
