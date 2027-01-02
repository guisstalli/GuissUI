import { useCallback, useEffect, useState } from 'react';

const CLE = 'guiss.site-du-jour';

/**
 * Site choisi pour la journée, gardé sur l'appareil : l'API ne dit pas à une
 * personne sur quel site elle travaille. `undefined` : tous les sites.
 */
export function useSiteDuJour() {
  const [site, setSite] = useState<number | undefined>();

  // Lu après le premier rendu, qui doit rester le même que celui du serveur.
  useEffect(() => {
    try {
      const garde = Number(window.localStorage.getItem(CLE));
      if (Number.isInteger(garde) && garde > 0) setSite(garde);
    } catch {
      /* stockage indisponible : tous les sites */
    }
  }, []);

  const choisir = useCallback((suivant: number | undefined) => {
    setSite(suivant);
    try {
      if (suivant) window.localStorage.setItem(CLE, String(suivant));
      else window.localStorage.removeItem(CLE);
    } catch {
      /* le choix reste pour cet écran */
    }
  }, []);

  return [site, choisir] as const;
}
