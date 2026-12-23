import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type {
  ListeAAppeler,
  PersonneAAppeler,
  ResultatAppel,
} from '../types/centre';

import { getAAppelerQueryOptions } from './get-a-appeler';

type UpdateAppelInput = {
  id: PersonneAAppeler['id'];
  resultat: ResultatAppel;
  /** Rang de la ligne à l'écran, pour la remettre à sa place après « Annuler ». */
  position?: number;
};

const updateAppel = ({
  id,
  resultat,
}: UpdateAppelInput): Promise<PersonneAAppeler> =>
  api.post<PersonneAAppeler>(
    `/notifications/a-appeler/${id}/`,
    { resultat },
    { silentErrors: true },
  );

/** Une personne prévenue sort de la liste ; un résultat annulé l'y remet. */
export function appliquerAppel(
  liste: ListeAAppeler | undefined,
  element: PersonneAAppeler,
  position = Number.POSITIVE_INFINITY,
): ListeAAppeler | undefined {
  if (!liste) return liste;
  const presente = liste.results.some((p) => p.id === element.id);
  if (element.resultat === 'prevenu') {
    return presente
      ? {
          count: Math.max(0, liste.count - 1),
          results: liste.results.filter((p) => p.id !== element.id),
        }
      : liste;
  }
  return presente
    ? {
        ...liste,
        results: liste.results.map((p) => (p.id === element.id ? element : p)),
      }
    : {
        count: liste.count + 1,
        results: [
          ...liste.results.slice(0, position),
          element,
          ...liste.results.slice(position),
        ],
      };
}

export const useUpdateAppel = ({
  onSuccess,
}: { onSuccess?: (element: PersonneAAppeler) => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAppel,
    onSuccess: async (reponse, { resultat, position }) => {
      const element = { ...reponse, resultat };
      const { queryKey } = getAAppelerQueryOptions();
      // Une lecture partie avant l'enregistrement remettrait l'ancien état.
      await queryClient.cancelQueries({ queryKey });
      onSuccess?.(element);
      queryClient.setQueryData(queryKey, (liste) =>
        appliquerAppel(liste, element, position),
      );
    },
  });
};
