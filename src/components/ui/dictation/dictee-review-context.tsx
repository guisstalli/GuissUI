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
  clear: (champ: DicteeChamp) => void;
};

const NOOP: DicteeReviewValue = {
  dicteeNonRelue: [],
  dicteeRelue: [],
  mark: () => {},
  clear: () => {},
};

const DicteeReviewContext = createContext<DicteeReviewValue>(NOOP);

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
  const [champs, setChamps] = useState<DicteeChamp[]>([]);
  const [relues, setRelues] = useState<DicteeChamp[]>([]);

  const mark = useCallback((champ: DicteeChamp) => {
    setChamps((prev) => (prev.includes(champ) ? prev : [...prev, champ]));
    setRelues((prev) =>
      prev.includes(champ) ? prev.filter((c) => c !== champ) : prev,
    );
  }, []);
  const clear = useCallback((champ: DicteeChamp) => {
    setChamps((prev) => {
      if (!prev.includes(champ)) return prev;
      // Un champ n'est « relu » que s'il avait été marqué dans cette session de formulaire.
      setRelues((r) => (r.includes(champ) ? r : [...r, champ]));
      return prev.filter((c) => c !== champ);
    });
  }, []);

  const value = useMemo(
    () => ({ dicteeNonRelue: champs, dicteeRelue: relues, mark, clear }),
    [champs, relues, mark, clear],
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
