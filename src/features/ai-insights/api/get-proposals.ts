import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';
import type { DjangoPaginatedResponse } from '@/types/api';

import { proposalSchema, type Proposal, type ProposalStatus } from '../types';

export type ProposalListParams = {
  limit?: number;
  offset?: number;
  status?: ProposalStatus | '';
};

export const getProposals = async (
  params: ProposalListParams = {},
): Promise<DjangoPaginatedResponse<Proposal>> => {
  const data = await api.get<DjangoPaginatedResponse<Proposal>>(
    '/ai-reports/insights/proposals/',
    { params },
  );
  const parsed = z.array(proposalSchema).safeParse(data?.results);
  if (!parsed.success) {
    console.warn(
      '[ai-insights] Dérive de contrat proposals:',
      parsed.error.issues,
    );
    return data;
  }
  return { ...data, results: parsed.data };
};

export const getProposalsQueryOptions = (params: ProposalListParams = {}) =>
  queryOptions({
    queryKey: ['ai-insights', 'proposals', params],
    queryFn: () => getProposals(params),
  });

export const useProposals = (params: ProposalListParams = {}) =>
  useQuery(getProposalsQueryOptions(params));
