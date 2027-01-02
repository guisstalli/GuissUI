import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

export type Changement = { cle: string; valeur: unknown };

/**
 * Change des réglages un par un, dans l'ordre donné, avec le même motif. Le
 * serveur n'inscrit rien pour une valeur qui ne change pas.
 */
export async function modifierReglages(
  changements: Changement[],
  motif: string,
): Promise<void> {
  for (const { cle, valeur } of changements) {
    await api.patch(
      `/reglages/${cle}/`,
      { valeur, motif },
      { silentErrors: true },
    );
  }
}

/**
 * Enregistre puis relit les réglages, même après un échec : une suite de
 * changements a pu s'arrêter en route.
 */
export const useEnregistrerReglages = <T>({
  enregistrer,
  onSuccess,
}: {
  enregistrer: (valeurs: T) => Promise<void>;
  onSuccess: () => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: enregistrer,
    onSuccess,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reglages'] }),
        queryClient.invalidateQueries({ queryKey: ['dictee', 'config'] }),
        // Ces réglages y sont recopiés : âge adulte, ruptures, effectif affiché.
        queryClient.invalidateQueries({ queryKey: ['clinic', 'settings'] }),
      ]),
  });
};
