'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

/** Lien interne qui quitte la page courante dans ce même onglet, sinon `null`. */
function lienQuittant(evenement: MouseEvent): string | null {
  const { button, metaKey, ctrlKey, shiftKey, altKey } = evenement;
  if (button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return null;
  const lien = (evenement.target as Element | null)?.closest?.('a[href]');
  if (!(lien instanceof HTMLAnchorElement)) return null;
  if (lien.target && lien.target !== '_self') return null;
  if (lien.hasAttribute('download')) return null;
  const url = new URL(lien.href, window.location.href);
  // Vers un autre site, le navigateur prévient lui-même (`beforeunload`).
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Position dans l'historique, quand le navigateur sait la donner. */
const positionHistorique = (): number | undefined =>
  (window as { navigation?: { currentEntry?: { index: number } } }).navigation
    ?.currentEntry?.index;

/**
 * Prévient avant de quitter la page tant que `resteUneSaisie()` est vrai :
 * fermeture ou rechargement de l'onglet, lien interne, bouton Précédent. Les
 * navigations par code (barre latérale) passent par `demanderAvant` du store.
 */
export function useGardeNavigation(
  resteUneSaisie: () => boolean,
  /** Texte de la question, quand la page n'est pas un examen. */
  description?: string,
): void {
  const router = useRouter();
  const routerRef = useRef(router);
  const verificateurRef = useRef(resteUneSaisie);
  useEffect(() => {
    routerRef.current = router;
    verificateurRef.current = resteUneSaisie;
  });

  useEffect(() => {
    const garde = useGardeNavigationStore.getState();
    const arreter = garde.surveiller(
      () => verificateurRef.current(),
      description,
    );
    const cheminPage = window.location.pathname;
    let position = positionHistorique();
    let retourEnCours = false;

    const avantFermeture = (evenement: BeforeUnloadEvent) => {
      if (!garde.resteUneSaisie()) return;
      evenement.preventDefault();
      // Encore exigé par d'anciens navigateurs ; le texte affiché est le leur.
      evenement.returnValue = '';
    };

    const auClic = (evenement: MouseEvent) => {
      const destination = lienQuittant(evenement);
      if (!destination || !garde.resteUneSaisie()) return;
      evenement.preventDefault();
      evenement.stopPropagation();
      garde.demanderAvant(() => routerRef.current.push(destination));
    };

    const auRetour = (evenement: PopStateEvent) => {
      if (window.location.pathname === cheminPage) {
        // Retour provoqué par nous-mêmes : le routeur n'a rien à restaurer.
        if (retourEnCours) evenement.stopImmediatePropagation();
        else position = positionHistorique();
        retourEnCours = false;
        return;
      }
      if (!garde.resteUneSaisie()) return;
      // L'adresse a déjà changé : on la rétablit, puis on pose la question.
      evenement.stopImmediatePropagation();
      const arrivee = positionHistorique();
      const pas =
        position === undefined || arrivee === undefined
          ? -1
          : arrivee - position;
      retourEnCours = true;
      window.history.go(-pas);
      garde.demanderAvant(() => window.history.go(pas));
    };

    window.addEventListener('beforeunload', avantFermeture);
    document.addEventListener('click', auClic, true);
    window.addEventListener('popstate', auRetour, true);
    return () => {
      arreter();
      window.removeEventListener('beforeunload', avantFermeture);
      document.removeEventListener('click', auClic, true);
      window.removeEventListener('popstate', auRetour, true);
    };
  }, [description]);
}
