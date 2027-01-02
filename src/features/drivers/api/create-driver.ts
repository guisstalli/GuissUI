import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useCleEnvoi } from '@/hooks/use-cle-envoi';
import { annoncerEchecSansReponse } from '@/lib/echec-sans-reponse';
import { posterUneFois } from '@/lib/envoi-unique';

import type { Driver, DriverCreate } from '../types/schemas';

/** Crée le conducteur ET sa fiche patient : même protection que `createPatient`. */
const createDriver = (data: DriverCreate, cle: string): Promise<Driver> =>
  posterUneFois('/conducteurs/create/', data, cle);

export const useCreateDriver = ({
  mutationConfig,
}: {
  mutationConfig?: { onSuccess?: (driver: Driver) => void };
} = {}) => {
  const queryClient = useQueryClient();
  const { clePour, oublier } = useCleEnvoi();
  return useMutation({
    mutationFn: (data: DriverCreate) => createDriver(data, clePour(data)),
    onError: annoncerEchecSansReponse,
    onSuccess: (driver) => {
      oublier();
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      // Un conducteur est un patient : il entre aussi dans leur liste.
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      mutationConfig?.onSuccess?.(driver);
    },
  });
};
