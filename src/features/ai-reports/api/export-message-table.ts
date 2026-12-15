import { useMutation } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { DownloadError, downloadPdf } from '@/utils/download-pdf';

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

/** Message selon la cause : réglage coupé (403), pas de tableau (404), autre. */
export const messageExportImpossible = (error: unknown): string => {
  if (error instanceof DownloadError) {
    if (error.status === 403) return "L'export des tableaux est désactivé.";
    if (error.status === 404) {
      return 'Cette réponse ne contient aucun tableau à exporter.';
    }
  }
  return "Le tableau de cette réponse n'a pas pu être exporté.";
};

export const useExportMessageTable = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: exportMessageTable,
    onError: (error) => {
      addNotification({
        type: 'error',
        title: 'Export impossible',
        message: messageExportImpossible(error),
      });
    },
  });
};
