import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';

import { getAdultExamQueryOptions } from './adult/get-adult-exams';
import { getChildExamQueryOptions } from './child/get-child-exams';

export type TypeExamen = 'adulte' | 'enfant';

const SEGMENT: Record<TypeExamen, string> = {
  adulte: 'adultes',
  enfant: 'enfants',
};

/** Un médecin (ou le SUPERUSER) valide la conclusion d'un examen (PRE-8). */
export const validerConclusion = ({
  type,
  id,
}: {
  type: TypeExamen;
  id: number;
}): Promise<unknown> =>
  api.post(`/depistage/examens/${SEGMENT[type]}/${id}/conclusion/valider/`);

export const useValiderConclusion = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: validerConclusion,
    onSuccess: (_data, { type, id }) => {
      const options =
        type === 'adulte'
          ? getAdultExamQueryOptions(id)
          : getChildExamQueryOptions(id);
      queryClient.invalidateQueries({ queryKey: options.queryKey });
      // Certificats, ordonnances et listes « à relire » dépendent du statut.
      queryClient.invalidateQueries({ queryKey: ['a-relire'] });
      queryClient.invalidateQueries({ queryKey: ['ordonnances'] });
      addNotification({
        type: 'success',
        title: 'Conclusion validée',
        message: 'La conclusion est validée : l’examen peut être terminé.',
      });
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de valider la conclusion.',
      });
    },
  });
};
