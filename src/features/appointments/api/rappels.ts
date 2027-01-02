import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Rappels } from '../types/reglages-agenda';

const CLE = ['rdv-rappels'];

const getRappels = (): Promise<Rappels> =>
  api.get('/rendez-vous/config/rappels/');

export const useRappels = () =>
  useQuery({ queryKey: CLE, queryFn: getRappels });

const updateRappels = (rappels: Partial<Rappels>): Promise<Rappels> =>
  api.put('/rendez-vous/config/rappels/', rappels);

export const useUpdateRappels = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateRappels,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CLE });
      // Le même rappel se lit aussi dans les réglages des notifications.
      qc.invalidateQueries({ queryKey: ['regles-notifications'] });
    },
  });
};
