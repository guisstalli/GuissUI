'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import type { DicteeChamp } from '@/lib/dictee/champs';

type DicteeReviewValue = {
  /** Champs dictés dont le texte n'a été ni corrigé ni marqué « Relu » (ordre d'apparition). */
  dicteeNonRelue: DicteeChamp[];
  /** Champs qui ont été dictés puis corrigés ou marqués « Relu » : à clore côté API (`dictee_relue`). */
  dicteeRelue: DicteeChamp[];
  mark: (champ: DicteeChamp) => void;
  /** Action explicite de relecture ou d'édition manuelle : bascule le champ dans `dicteeRelue`. */
  markReviewed: (champ: DicteeChamp) => void;
  /** Retrait pur (ex. démontage du champ sans relecture) : ne marque PAS le champ comme relu (D19 / P1-33). */
  clear: (champ: DicteeChamp) => void;
};

const NOOP: DicteeReviewValue = {
  dicteeNonRelue: [],
  dicteeRelue: [],
  mark: () => {},
  markReviewed: () => {},
  clear: () => {},
};

const DicteeReviewContext = createContext<DicteeReviewValue>(NOOP);

type DicteeReviewState = {
  nonRelue: DicteeChamp[];
  relue: DicteeChamp[];
};

/**
 * Suit les champs dictés non relus d'un formulaire (décision D19 : le texte dicté est surligné jusqu'à relecture, mais
 * l'enregistrement n'est JAMAIS bloqué). Le formulaire lit `dicteeNonRelue` via {@link useDicteeReview} pour tracer la
 * marque à l'enregistrement (champ API `dictee_non_relue: string[]`). Sans fournisseur, les champs fonctionnent seuls.
 */
export function DicteeReviewProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<DicteeReviewState>({
    nonRelue: [],
    relue: [],
  });

  const mark = useCallback((champ: DicteeChamp) => {
    setState((prev) => ({
      nonRelue: prev.nonRelue.includes(champ)
        ? prev.nonRelue
        : [...prev.nonRelue, champ],
      relue: prev.relue.includes(champ)
        ? prev.relue.filter((c) => c !== champ)
        : prev.relue,
    }));
  }, []);

  const markReviewed = useCallback((champ: DicteeChamp) => {
    setState((prev) => {
      if (!prev.nonRelue.includes(champ)) return prev;
      return {
        nonRelue: prev.nonRelue.filter((c) => c !== champ),
        relue: prev.relue.includes(champ) ? prev.relue : [...prev.relue, champ],
      };
    });
  }, []);

  const clear = useCallback((champ: DicteeChamp) => {
    setState((prev) => {
      if (!prev.nonRelue.includes(champ)) return prev;
      return {
        nonRelue: prev.nonRelue.filter((c) => c !== champ),
        relue: prev.relue,
      };
    });
  }, []);

  const value = useMemo(
    () => ({
      dicteeNonRelue: state.nonRelue,
      dicteeRelue: state.relue,
      mark,
      markReviewed,
      clear,
    }),
    [state.nonRelue, state.relue, mark, markReviewed, clear],
  );
  return (
    <DicteeReviewContext.Provider value={value}>
      {children}
    </DicteeReviewContext.Provider>
  );
}

export function useDicteeReview(): DicteeReviewValue {
  return useContext(DicteeReviewContext);
}
