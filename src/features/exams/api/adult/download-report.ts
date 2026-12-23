import { useMutation } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { downloadPdf, messageEchecPdf } from '@/utils/download-pdf';

export const useDownloadAdultReport = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: (examId: number) =>
      downloadPdf(
        `/depistage/examens/adultes/${examId}/report/pdf/`,
        `rapport-adulte-${examId}.pdf`,
      ),
    onError: (error) => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEchecPdf(
          error,
          'Impossible de générer le rapport PDF.',
        ),
      });
    },
  });
};

export const useDownloadAdultConclusion = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: (examId: number) =>
      downloadPdf(
        `/depistage/examens/adultes/${examId}/conclusion/pdf/`,
        `conclusion-adulte-${examId}.pdf`,
      ),
    onError: (error) => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEchecPdf(
          error,
          'Impossible de générer le PDF de conclusion.',
        ),
      });
    },
  });
};
