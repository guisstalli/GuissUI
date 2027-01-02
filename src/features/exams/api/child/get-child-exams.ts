import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ExamenChildDetailApi } from '../../types/api-schemas';

export const getChildExam = (id: number): Promise<ExamenChildDetailApi> =>
  api.get<ExamenChildDetailApi>(`/depistage/examens/enfants/${id}/`);

export const getChildExamQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['exams', 'child', id],
    queryFn: () => getChildExam(id),
    enabled: id > 0,
  });

type UseChildExamOptions = {
  id: number;
  enabled?: boolean;
};

export const useChildExam = ({ id, enabled = true }: UseChildExamOptions) =>
  useQuery({
    ...getChildExamQueryOptions(id),
    enabled: enabled && !!id,
  });
