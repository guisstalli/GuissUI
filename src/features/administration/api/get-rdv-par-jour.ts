import { useQueries } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/** Nombre de rendez-vous par statut. Aucun nom de patient. */
type ComptesRdv = {
  en_attente: number;
  confirme: number;
  present: number;
  absent: number;
  annule: number;
};

/** Un appel par jour : l'API ne compte que sur une date. */
export const useRdvParJour = (jours: string[]) =>
  useQueries({
    queries: jours.map((date) => ({
      queryKey: ['rdv-stats', date],
      queryFn: (): Promise<ComptesRdv> =>
        api.get('/rendez-vous/statistiques/', { params: { date } }),
    })),
    combine: (requetes) => ({
      isPending: requetes.some(({ isPending }) => isPending),
      isError: requetes.some(({ isError }) => isError),
      refetch: () =>
        requetes.forEach(({ isError, refetch }) => isError && refetch()),
      jours: requetes.flatMap(({ data }, rang) =>
        data
          ? [
              {
                date: jours[rang],
                presents: data.present,
                // Annulés exclus.
                total:
                  data.en_attente + data.confirme + data.present + data.absent,
              },
            ]
          : [],
      ),
    }),
  });
