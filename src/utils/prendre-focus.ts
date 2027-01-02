/**
 * À passer en `ref` : le bouton prend le focus en apparaissant. Pour une
 * question ouverte dans la page, hors d'une fenêtre qui le ferait déjà.
 */
export const prendreFocus = (element: HTMLElement | null) => element?.focus();
