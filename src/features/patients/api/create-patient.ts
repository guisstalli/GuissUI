import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useNotifications } from '@/components/ui/notifications';
import { useCleEnvoi } from '@/hooks/use-cle-envoi';
import { annoncerEchecSansReponse } from '@/lib/echec-sans-reponse';
import { posterUneFois } from '@/lib/envoi-unique';
import { MutationConfig } from '@/lib/react-query';

import type { Patient, PatientCreate } from '../types/types';

/**
 * Créer un nouveau patient. Renvoyer la même `cle` rend la fiche déjà créée.
 */
export const createPatient = (
  data: PatientCreate,
  cle: string,
): Promise<Patient> =>
  posterUneFois<Patient>('/depistage/patients/create/', data, cle);

type UseCreatePatientOptions = {
  mutationConfig?: MutationConfig<typeof createPatient>;
};

/**
 * Hook React Query mutation pour créer un patient
 */
export const useCreatePatient = ({
  mutationConfig = {},
}: UseCreatePatientOptions = {}) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const { clePour, oublier } = useCleEnvoi();

  const { onSuccess, ...restConfig } = mutationConfig;

  return useMutation({
    mutationFn: (data: PatientCreate) => createPatient(data, clePour(data)),
    onSuccess: (data, ...args) => {
      oublier();
      queryClient.invalidateQueries({
        queryKey: ['patients'],
        exact: false,
      });
      addNotification({
        type: 'success',
        title: 'Patient créé',
        message: `Le patient ${data.full_name} a été créé avec succès.`,
      });
      onSuccess?.(data, ...args);
    },
    onError: annoncerEchecSansReponse,
    ...restConfig,
  });
};
