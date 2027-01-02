import { useQuery } from '@tanstack/react-query';

import { fetchAllPages } from '@/lib/fetch-all-pages';
import { aujourdhui } from '@/utils/dates-fr';

import type { RendezVous } from '../types/schemas';

import { getRdvList } from './get-rdv-list';

/** Tous les rendez-vous d'aujourd'hui, passés compris, avec leur motif. */
export const useRdvDuJour = ({
  enabled = true,
}: { enabled?: boolean } = {}) => {
  const jour = aujourdhui();
  return useQuery({
    queryKey: ['rdv', 'list', 'jour', jour],
    queryFn: async (): Promise<RendezVous[]> => {
      const { results } = await fetchAllPages(
        (page) => getRdvList({ date_from: jour, date_to: jour, ...page }),
        100,
      );
      return results;
    },
    staleTime: 30_000,
    enabled,
  });
};
