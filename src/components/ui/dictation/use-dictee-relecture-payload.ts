import { useMemo } from 'react';

import type { DicteeRelecturePayload } from '@/lib/dictee/champs';

import { useDicteeReview } from './dictee-review-context';

/** Charge utile `dictee_non_relue` / `dictee_relue` à joindre à l'enregistrement d'un examen (vide sans fournisseur ni dictée). */
export function useDicteeRelecturePayload(): DicteeRelecturePayload {
  const { dicteeNonRelue, dicteeRelue } = useDicteeReview();
  return useMemo(
    () => ({
      ...(dicteeNonRelue.length > 0 && { dictee_non_relue: dicteeNonRelue }),
      ...(dicteeRelue.length > 0 && { dictee_relue: dicteeRelue }),
    }),
    [dicteeNonRelue, dicteeRelue],
  );
}
