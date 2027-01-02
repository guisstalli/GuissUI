import { useState } from 'react';

import { useDebounce } from '@/hooks/use-debounce';

import type { Compte } from '../types/schemas';
import {
  lireJour,
  proposer,
  type Proposition,
  type SujetJournal,
} from '../utils/recherche-journal';

const SANS_PERIODE = { du: '', au: '' };

/**
 * Un seul champ pour un nom, une action ou une date. L'API filtre par numéro de
 * compte, par code et par date, pas par texte : l'écran traduit ce qui est
 * écrit, et demande de préciser quand plusieurs réponses conviennent.
 */
export function useRechercheJournal<T>(
  comptes: Compte[],
  sujets: SujetJournal<T>[],
) {
  const [texte, setTexte] = useState('');
  const [choix, setChoix] = useState<Proposition<T>>();
  const [periode, setPeriode] = useState(SANS_PERIODE);

  const cherche = useDebounce(texte).trim();
  const jour = lireJour(cherche);
  const trouvees = choix || jour ? [] : proposer<T>(cherche, comptes, sujets);
  const retenue = choix ?? (trouvees.length === 1 ? trouvees[0] : undefined);
  const du = jour ?? periode.du;
  const au = jour ?? periode.au;

  return {
    texte,
    periode,
    /** À montrer en boutons : plusieurs réponses conviennent. */
    propositions: trouvees.length > 1 ? trouvees : [],
    filtres: {
      compte: retenue && 'compte' in retenue ? retenue.compte : undefined,
      sujet: retenue && 'sujet' in retenue ? retenue.sujet : undefined,
      date_from: du ? `${du}T00:00:00` : undefined,
      date_to: au ? `${au}T23:59:59` : undefined,
    },
    /** Texte qui ne désigne ni une personne, ni une action, ni une date. */
    texteLibre:
      cherche.length > 1 && !jour && !retenue && trouvees.length === 0
        ? cherche
        : '',
    filtre: Boolean(cherche || choix || periode.du || periode.au),
    ecrire: (valeur: string) => {
      setTexte(valeur);
      setChoix(undefined);
    },
    choisir: (proposition: Proposition<T>) => {
      setTexte(proposition.libelle);
      setChoix(proposition);
    },
    setPeriode,
    toutAfficher: () => {
      setTexte('');
      setChoix(undefined);
      setPeriode(SANS_PERIODE);
    },
  };
}

export type RechercheJournal<T> = ReturnType<typeof useRechercheJournal<T>>;
