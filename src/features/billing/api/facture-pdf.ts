import { useCallback } from 'react';

import { downloadPdf } from '@/utils/download-pdf';

type UseDownloadFacturePdfResult = {
  download: (factureId: number, numero: string) => Promise<void>;
};

/**
 * Imperative hook that triggers a PDF download for a facture using the
 * shared `downloadPdf` utility (which handles auth + Accept headers).
 */
export function useDownloadFacturePdf(): UseDownloadFacturePdfResult {
  const download = useCallback(
    async (factureId: number, numero: string): Promise<void> => {
      await downloadPdf(
        `/billing/factures/${factureId}/pdf/`,
        `facture-${numero}.pdf`,
        { method: 'GET' },
      );
    },
    [],
  );

  return { download };
}
