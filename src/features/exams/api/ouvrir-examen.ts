import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

export interface NouvelExamen {
  patientId: number;
  estAdulte: boolean;
  siteId: number;
  /** Second examen assumé : sort l'examen des doublons. */
  motif?: string;
  /** Réponse à la garde réglée sur « confirmer ». */
  confirmer?: boolean;
}

/** Examen récent du même patient, rendu par l'API avec un 409. */
export interface ExamenRecent {
  examen_existant_id: number;
  action?: 'bloquer' | 'confirmer' | 'avertir';
  il_y_a_minutes?: number;
  site_libelle?: string | null;
  meme_site?: boolean;
}

const ouvrirExamen = ({
  patientId,
  estAdulte,
  siteId,
  motif,
  confirmer,
}: NouvelExamen): Promise<{
  id: number;
  avertissement?: { message?: string };
}> =>
  api.post(
    `/depistage/examens/${estAdulte ? 'adultes' : 'enfants'}/create/`,
    {
      patient_id: patientId,
      site_id: siteId,
      // Un motif vide vaut « examen ordinaire » : le serveur doit alors
      // continuer de refuser.
      ...(motif?.trim() && { motif_reprise: motif.trim() }),
      ...(confirmer && { confirmer: true }),
    },
    // Un 409 est un résultat, pas une panne : l'écran propose de reprendre.
    { silentStatusCodes: [409] },
  );

export function examenRecentDepuis(erreur: unknown): ExamenRecent | null {
  const { status, data } = (erreur ?? {}) as {
    status?: number;
    data?: Partial<ExamenRecent>;
  };
  return status === 409 && data?.examen_existant_id
    ? (data as ExamenRecent)
    : null;
}

/** Ouvre un examen adulte ou enfant. L'appelant traite le 409. */
export const useOuvrirExamen = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  return useMutation({
    mutationFn: ouvrirExamen,
    onSuccess: ({ avertissement }) => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      queryClient.invalidateQueries({ queryKey: ['patient-exams'] });
      // Garde réglée sur « avertir » : l'examen est créé, et on prévient.
      if (avertissement?.message) {
        addNotification({
          type: 'warning',
          title: 'Autre examen récent',
          message: avertissement.message,
        });
      }
    },
  });
};
