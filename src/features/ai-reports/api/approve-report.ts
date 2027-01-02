import { useMutation, useQueryClient } from '@tanstack/react-query';

import { DELAIS } from '@/config/delais';
import { api } from '@/lib/api-client';

import type { ReportDetail } from '../types';

/** Approuve un rapport à relire. */
export const approveReport = (reportId: number): Promise<ReportDetail> =>
  api.post(`/ai-reports/${reportId}/approve/`, {}, { delaiMs: DELAIS.PDF_MS });

export const useApproveReport = ({
  mutationConfig,
}: {
  mutationConfig?: { onSuccess?: (report: ReportDetail) => void };
} = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveReport,
    onSuccess: (report) => {
      // Le préfixe couvre liste ET détail (['ai-reports', 'detail', id]).
      queryClient.invalidateQueries({ queryKey: ['ai-reports'] });
      mutationConfig?.onSuccess?.(report);
    },
  });
};
