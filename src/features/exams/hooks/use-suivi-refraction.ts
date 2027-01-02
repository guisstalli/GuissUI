import { useCallback, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import type { RefractionApi } from '../types/api-schemas';
import {
  CHAMPS_CORRECTION,
  type ChampCorrection,
  type SourceCorrection,
  sourceCorrection,
  type ValeursCorrection,
} from '../utils/correction-ordonnance';
import { fusionnerBloc, memeValeur } from '../utils/fusion-saisie';
import type { OrdonnanceFormValues } from '../utils/ordonnance-schema';

type Refraction = RefractionApi | null | undefined;

/** Ce qu'il faut dire d'une réfraction changée depuis l'ouverture du volet. */
export type AlerteRefraction =
  | { type: 'mise-a-jour' }
  /** Valeurs retouchées ici ET changées en réfraction : un choix est attendu. */
  | { type: 'ecarts'; champs: ChampCorrection[]; refraction: ValeursCorrection }
  /** Plus rien n'est prescrit : garder ou retirer l'ordonnance. */
  | { type: 'retiree' };

interface Suivi {
  /** Dernières valeurs reprises : ce qui en diffère a été retouché à la main. */
  base: ValeursCorrection;
  /** `base` vient d'une prescription : une mesure ne la remplace jamais. */
  basePrescrite: boolean;
  source: SourceCorrection;
}

const memeSource = (a: SourceCorrection, b: SourceCorrection): boolean =>
  a.prescrite === b.prescrite &&
  CHAMPS_CORRECTION.every((champ) =>
    memeValeur(a.valeurs[champ], b.valeurs[champ]),
  );

/**
 * Garde l'ordonnance de lunettes ouverte d'accord avec la réfraction
 * enregistrée : sans lui, une correction revue après l'ouverture du volet
 * laissait partir l'ancienne, signée par le médecin.
 */
export function useSuiviRefraction(form: UseFormReturn<OrdonnanceFormValues>) {
  const suiviRef = useRef<Suivi | null>(null);
  // Lue par l'enregistrement, qui n'attend pas le rendu suivant : d'où la ref.
  const alerteRef = useRef<AlerteRefraction | null>(null);
  const [alerte, setAlerte] = useState<AlerteRefraction | null>(null);
  const [prescrite, setPrescrite] = useState(false);

  const alerter = useCallback((suite: AlerteRefraction | null) => {
    alerteRef.current = suite;
    setAlerte(suite);
  }, []);

  const lire = useCallback(
    (): ValeursCorrection =>
      Object.fromEntries(
        CHAMPS_CORRECTION.map((champ) => [champ, form.getValues(champ)]),
      ) as ValeursCorrection,
    [form],
  );
  const poser = useCallback(
    (valeurs: Partial<Record<ChampCorrection, unknown>>) =>
      Object.entries(valeurs).forEach(([champ, valeur]) =>
        form.setValue(champ as ChampCorrection, (valeur ?? null) as never),
      ),
    [form],
  );

  /** À l'ouverture du volet ; `reprises` : valeurs posées, si elles viennent d'ailleurs. */
  const commencer = useCallback(
    (refraction: Refraction, reprises?: ValeursCorrection) => {
      const source = sourceCorrection(refraction);
      suiviRef.current = {
        base: reprises ?? source.valeurs,
        basePrescrite: source.prescrite,
        source,
      };
      setPrescrite(source.prescrite);
      alerter(null);
    },
    [alerter],
  );

  /** Recharge ce qui n'a pas été retouché. Rend vrai s'il y a du nouveau à voir. */
  const suivre = useCallback(
    (refraction: Refraction): boolean => {
      const suivi = suiviRef.current;
      if (!suivi) return false;
      const source = sourceCorrection(refraction);
      if (memeSource(source, suivi.source)) return false;

      if (!source.prescrite && suivi.basePrescrite) {
        suiviRef.current = { ...suivi, source };
        // Déjà dit : une mesure reprise depuis n'y change rien.
        if (!suivi.source.prescrite) return false;
        alerter({ type: 'retiree' });
        return true;
      }
      const { aMettreAJour, enConflit } = fusionnerBloc(
        suivi.base,
        lire(),
        source.valeurs,
      );
      poser(aMettreAJour);
      suiviRef.current = {
        base: source.valeurs,
        basePrescrite: source.prescrite,
        source,
      };
      setPrescrite(source.prescrite);

      const avant = alerteRef.current;
      const attendus = avant?.type === 'ecarts' ? avant.champs : [];
      const courant = lire();
      const champs = CHAMPS_CORRECTION.filter(
        (champ) =>
          (attendus.includes(champ) || enConflit.includes(champ)) &&
          !memeValeur(courant[champ], source.valeurs[champ]),
      );
      if (champs.length > 0) {
        alerter({ type: 'ecarts', champs, refraction: source.valeurs });
        return true;
      }
      const change = Object.keys(aMettreAJour).length > 0;
      alerter(
        change || (avant && avant.type !== 'retiree')
          ? { type: 'mise-a-jour' }
          : null,
      );
      return change;
    },
    [alerter, lire, poser],
  );

  /** Un choix est encore attendu de la personne. */
  const choixAttendu = useCallback((): boolean => {
    const courante = alerteRef.current;
    if (courante?.type === 'retiree') return true;
    if (courante?.type !== 'ecarts') return false;
    const valeurs = lire();
    return courante.champs.some(
      (champ) => !memeValeur(valeurs[champ], courante.refraction[champ]),
    );
  }, [lire]);

  const reprendre = useCallback(() => {
    const courante = alerteRef.current;
    if (courante?.type !== 'ecarts') return;
    poser(
      Object.fromEntries(
        courante.champs.map((champ) => [champ, courante.refraction[champ]]),
      ),
    );
    alerter(null);
  }, [alerter, poser]);

  const garder = useCallback(() => alerter(null), [alerter]);

  return {
    alerte,
    prescrite,
    commencer,
    suivre,
    choixAttendu,
    reprendre,
    garder,
  };
}
