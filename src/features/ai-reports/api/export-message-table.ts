import { useMutation } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { downloadPdf } from '@/utils/download-pdf';

export type ExportFormat = 'xlsx' | 'csv';

type ExportMessageTableInput = {
  conversationId: number;
  messageId: number;
  format: ExportFormat;
};

/**
 * Télécharge le tableau chiffré d'une réponse de l'assistant. Le serveur le
 * construit depuis les agrégats déjà calculés : effectifs sous le seuil
 * d'anonymat masqués, aucune donnée nominative.
 *
 * `downloadPdf` est un téléchargement authentifié générique (Accept étendu à
 * tout type) : il sert ici pour un tableur.
 */
export const exportMessageTable = ({
  conversationId,
  messageId,
  format,
}: ExportMessageTableInput): Promise<void> =>
  downloadPdf(
    `/ai-reports/conversations/${conversationId}/messages/${messageId}/export/?export_format=${format}`,
    `guiss-assistant-${conversationId}-${messageId}.${format}`,
  );

export const useExportMessageTable = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: exportMessageTable,
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Export impossible',
        message: "Le tableau de cette réponse n'a pas pu être exporté.",
      });
    },
  });
};
