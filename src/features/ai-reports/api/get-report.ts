import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import { reportDetailSchema, type ReportDetail } from '../types';

export const getReport = async (reportId: number): Promise<ReportDetail> => {
  const data = await api.get<ReportDetail>(`/ai-reports/${reportId}/`);
  const parsed = reportDetailSchema.safeParse(data);
  if (!parsed.success) {
    console.warn('[ai-reports] Dérive de contrat report:', parsed.error.issues);
    return data;
  }
  return parsed.data;
};

export const getReportQueryOptions = (reportId: number) =>
  queryOptions({
    queryKey: ['ai-reports', 'detail', reportId],
    queryFn: () => getReport(reportId),
  });

/** Lecture simple, sans polling — voir hooks/use-report-polling pour le suivi
 *  d'une génération en cours. */
export const useReport = (
  reportId: number,
  { enabled = true }: { enabled?: boolean } = {},
) => useQuery({ ...getReportQueryOptions(reportId), enabled });
