import { create } from 'zustand';

type Demande = {
  titre: string;
  description: string;
  libelleConfirmer: string;
  confirmer: () => void;
};

const DESCRIPTION_EXAMEN =
  'Des modifications de cet examen ne sont pas enregistrées.';

type GardeNavigationStore = {
  /** Une fonction par formulaire surveillé : dit s'il reste une saisie non enregistrée. */
  verificateurs: (() => boolean)[];
  /** Question posée à l'utilisateur, ou `null`. */
  demande: Demande | null;
  /** L'utilisateur a accepté de quitter : ne plus le retenir. */
  sortieConfirmee: boolean;
  /** Un brouillon retrouvé attend encore une réponse. */
  brouillonEnAttente: boolean;
  /** Ce que dit la question par défaut : dépend de la page surveillée. */
  descriptionPage: string;
  surveiller: (verificateur: () => boolean, description?: string) => () => void;
  resteUneSaisie: () => boolean;
  /**
   * Exécute `action` tout de suite, ou après confirmation s'il reste une saisie.
   * `efface` : l'action supprime aussi le brouillon retrouvé, donc la question
   * se pose également pour lui.
   */
  demanderAvant: (
    action: () => void,
    options?: Partial<Omit<Demande, 'confirmer'>> & {
      quitte?: boolean;
      efface?: boolean;
    },
  ) => void;
  repondre: (confirme: boolean) => void;
};

/**
 * Garde contre la perte d'une saisie non enregistrée. Un store et non un état
 * local : la barre latérale (profil, déconnexion) doit poser la question alors
 * qu'elle ne connaît pas la page d'examen.
 */
export const useGardeNavigationStore = create<GardeNavigationStore>(
  (set, get) => ({
    verificateurs: [],
    demande: null,
    sortieConfirmee: false,
    brouillonEnAttente: false,
    descriptionPage: DESCRIPTION_EXAMEN,
    surveiller: (verificateur, description = DESCRIPTION_EXAMEN) => {
      set((etat) => ({
        descriptionPage: description,
        verificateurs: [...etat.verificateurs, verificateur],
        sortieConfirmee: false,
      }));
      return () =>
        set((etat) => ({
          verificateurs: etat.verificateurs.filter((v) => v !== verificateur),
        }));
    },
    resteUneSaisie: () =>
      !get().sortieConfirmee && get().verificateurs.some((v) => v()),
    demanderAvant: (
      action,
      { quitte = true, efface = false, ...textes } = {},
    ) => {
      const brouillonPerdu = efface && get().brouillonEnAttente;
      if (!get().resteUneSaisie() && !brouillonPerdu) {
        action();
        return;
      }
      set({
        demande: {
          titre: 'Quitter sans enregistrer ?',
          description: get().descriptionPage,
          libelleConfirmer: 'Quitter sans enregistrer',
          ...textes,
          confirmer: () => {
            if (quitte) set({ sortieConfirmee: true });
            action();
          },
        },
      });
    },
    repondre: (confirme) => {
      const { demande } = get();
      set({ demande: null });
      if (confirme) demande?.confirmer();
    },
  }),
);
