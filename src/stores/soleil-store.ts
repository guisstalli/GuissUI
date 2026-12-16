import { create } from 'zustand';

export const SOLEIL_STORAGE_KEY = 'guiss.soleil';
const SOLEIL_CLASS = 'soleil';

type SoleilStore = {
  actif: boolean;
  /** Relit la préférence mémorisée sur cet appareil et l'applique. */
  hydrate: () => void;
  toggle: () => void;
  set: (actif: boolean) => void;
};

function appliquerClasse(actif: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle(SOLEIL_CLASS, actif);
}

// Le stockage navigateur peut être absent ou lever (fenêtre privée, données
// bloquées) : la préférence est un confort, jamais une condition de rendu.
function lire(): boolean {
  try {
    return window.localStorage.getItem(SOLEIL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function ecrire(actif: boolean) {
  try {
    window.localStorage.setItem(SOLEIL_STORAGE_KEY, actif ? '1' : '0');
  } catch {
    /* préférence non mémorisée : sans conséquence */
  }
}

export const useSoleilStore = create<SoleilStore>((set, get) => ({
  actif: false,
  hydrate: () => {
    const actif = lire();
    appliquerClasse(actif);
    set({ actif });
  },
  set: (actif) => {
    appliquerClasse(actif);
    ecrire(actif);
    set({ actif });
  },
  toggle: () => get().set(!get().actif),
}));
