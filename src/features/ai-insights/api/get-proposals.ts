import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import type { DjangoPaginatedResponse } from '@/types/api';

import { proposalSchema, type Proposal } from '../types';

/**
 * Toutes les propositions ; l'API ne compte pas par état, les tuiles le font.
 * `null` quand le serveur ferme l'écran (il l'est en production).
 */
export const getProposals = async (): Promise<Proposal[] | null> => {
  try {
    const { results } = await fetchAllPages(
      (page) =>
        api.get<DjangoPaginatedResponse<Proposal>>(
          '/ai-reports/insights/proposals/',
          { params: page, silentErrors: true, silentForbidden: true },
        ),
      50,
    );
    return z.array(proposalSchema).parse(results);
  } catch (erreur) {
    if ((erreur as { status?: number }).status === 403) return null;
    throw erreur;
  }
};

export const getProposalsQueryOptions = () =>
  queryOptions({
    queryKey: ['ai-insights', 'proposals'],
    queryFn: getProposals,
  });

export const useProposals = () => useQuery(getProposalsQueryOptions());
