import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import {
  reunionRelectureSchema,
  type ReunionRelecture,
} from '../types/schemas';
import { debutQuatreSemaines } from '../utils/examen';

/**
 * GET /analytics/relecture/reunion/ : les trois listes réunies, un examen une
 * seule fois. Toujours bornée : sans date, l'API relit tout l'historique.
 */
export const getRelecturesSuggerees = async (
  dateDebut: string,
): Promise<ReunionRelecture> =>
  reunionRelectureSchema.parse(
    await api.get('/analytics/relecture/reunion/', {
      params: { date_debut: dateDebut },
      silentErrors: true,
    }),
  );

export const getRelecturesSuggereesQueryOptions = (
  dateDebut = debutQuatreSemaines(),
) =>
  queryOptions({
    queryKey: ['a-relire', 'relectures-suggerees', dateDebut],
    queryFn: () => getRelecturesSuggerees(dateDebut),
    staleTime: 60_000,
  });

export const useRelecturesSuggerees = ({
  enabled = true,
}: { enabled?: boolean } = {}) =>
  useQuery({ ...getRelecturesSuggereesQueryOptions(), enabled });
