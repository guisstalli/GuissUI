import { useMutation, useQueryClient } from '@tanstack/react-query';

import { DELAIS } from '@/config/delais';
import { api } from '@/lib/api-client';

import type { GenerateReportResponse } from '../types';

type GenerateReportInput = {
  /** Absent pour une demande libre, décrite par `prompt`. */
  report_type?: string;
  prompt?: string;
  filters: { date_start: string; date_end: string; site_id?: number[] };
};

/** Demande de rapport : le serveur répond 202 et le rédige ensuite. */
export const generateReport = (
  input: GenerateReportInput,
): Promise<GenerateReportResponse> =>
  api.post('/ai-reports/generate/', input, { delaiMs: DELAIS.IA_MS });

export const useGenerateReport = ({
  mutationConfig,
}: {
  mutationConfig?: {
    onSuccess?: (response: GenerateReportResponse) => void;
  };
} = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateReport,
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['ai-reports'] });
      mutationConfig?.onSuccess?.(response);
    },
  });
};
