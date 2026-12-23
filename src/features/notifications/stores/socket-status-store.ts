import { create } from 'zustand';

type SocketStatusStore = {
  isConnected: boolean;
  setConnected: (isConnected: boolean) => void;
};

/**
 * État de la socket des notifications. Elle est montée une seule fois pour
 * toute l'application : un store permet au compteur de non-lues d'adapter son
 * sondage sans ouvrir une seconde connexion.
 */
export const useSocketStatusStore = create<SocketStatusStore>((set) => ({
  isConnected: false,
  setConnected: (isConnected) => set({ isConnected }),
}));
