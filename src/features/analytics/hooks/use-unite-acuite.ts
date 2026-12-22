import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { UNITE_ACUITE_DEFAUT, type UniteAcuite } from '../types/types';

const PARAMETRE = 'unite';

/**
 * Unité de comptage de la carte d'acuité (C20, décision 38), tenue dans l'URL
 * (`?unite=examen`) : le choix se partage et survit au rechargement.
 * Défaut : par patient, sans paramètre dans l'URL.
 */
export const useUniteAcuite = (): [
  UniteAcuite,
  (unite: UniteAcuite) => void,
] => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const brut = searchParams?.get(PARAMETRE);
  const unite: UniteAcuite = brut === 'examen' ? 'examen' : UNITE_ACUITE_DEFAUT;

  const changer = useCallback(
    (suivante: UniteAcuite) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      if (suivante === UNITE_ACUITE_DEFAUT) params.delete(PARAMETRE);
      else params.set(PARAMETRE, suivante);
      const requete = params.toString();
      router.replace(requete ? `${pathname}?${requete}` : pathname, {
        scroll: false,
      });
    },
    [searchParams, router, pathname],
  );

  return [unite, changer];
};
