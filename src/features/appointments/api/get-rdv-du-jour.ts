import { useQuery } from '@tanstack/react-query';

import { fetchAllPages } from '@/lib/fetch-all-pages';
import { aujourdhui } from '@/utils/dates-fr';

import type { RendezVous } from '../types/schemas';

import { getRdvList } from './get-rdv-list';

interface Options {
  enabled?: boolean;
}

/** Tous les rendez-vous d'une période, bornes comprises. */
export const useRdvPeriode = (
  du: string,
  au: string,
  { enabled = true }: Options = {},
) =>
  useQuery({
    queryKey: ['rdv', 'list', 'periode', du, au],
    queryFn: async (): Promise<RendezVous[]> => {
      const { results } = await fetchAllPages(
        (page) => getRdvList({ date_from: du, date_to: au, ...page }),
        100,
      );
      return results;
    },
    staleTime: 30_000,
    enabled,
  });

/** Tous les rendez-vous d'un jour, passés compris, avec leur motif. */
export const useRdvDuJour = ({
  jour = aujourdhui(),
  ...options
}: Options & { jour?: string } = {}) => useRdvPeriode(jour, jour, options);
