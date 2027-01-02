import { create } from 'zustand';

import { PERIMETRE_ENTIER, type PerimetreCarnet } from '../utils/perimetre';

type EtatPerimetre = {
  perimetre: PerimetreCarnet;
  choisir: (suivant: PerimetreCarnet) => void;
};

/**
 * Périmètre du carnet. Hors du composant parce que la première réponse change
 * l'adresse (/assistant-ia → /assistant-ia/[id]) et remonte donc l'écran.
 */
export const usePerimetreCarnet = create<EtatPerimetre>((set) => ({
  perimetre: PERIMETRE_ENTIER,
  choisir: (perimetre) => set({ perimetre }),
}));
