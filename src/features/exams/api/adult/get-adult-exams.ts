import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ExamenAdultDetailApi } from '../../types/api-schemas';

export const getAdultExam = (id: number): Promise<ExamenAdultDetailApi> =>
  api.get<ExamenAdultDetailApi>(`/depistage/examens/adultes/${id}/`);

export const getAdultExamQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['exams', 'adult', id],
    queryFn: () => getAdultExam(id),
    enabled: id > 0,
  });

type UseAdultExamOptions = {
  id: number;
  enabled?: boolean;
};

export const useAdultExam = ({ id, enabled = true }: UseAdultExamOptions) =>
  useQuery({
    ...getAdultExamQueryOptions(id),
    enabled: enabled && !!id,
  });
