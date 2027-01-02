import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { MedicamentAdmin, MedicamentInput } from '../types/schemas';

const createMedicament = (data: MedicamentInput): Promise<MedicamentAdmin> =>
  api.post('/depistage/medicaments/', data);

const updateMedicament = ({
  id,
  data,
}: {
  id: number;
  data: Partial<MedicamentInput> & { actif?: boolean };
}): Promise<MedicamentAdmin> =>
  api.patch(`/depistage/medicaments/${id}/`, data);

function useInvalidator() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['medicaments-admin'] });
}

export const useCreateMedicament = (opts: { onSuccess?: () => void } = {}) => {
  const invalidate = useInvalidator();
  return useMutation({
    mutationFn: createMedicament,
    onSuccess: () => {
      invalidate();
      opts.onSuccess?.();
    },
  });
};

export const useUpdateMedicament = (opts: { onSuccess?: () => void } = {}) => {
  const invalidate = useInvalidator();
  return useMutation({
    mutationFn: updateMedicament,
    onSuccess: () => {
      invalidate();
      opts.onSuccess?.();
    },
  });
};

/**
 * Propose ou retire un médicament. L'état voulu part tel quel : un second clic,
 * ou une autre personne au même moment, ne peut pas le retourner.
 */
export const useActiverMedicament = (
  opts: { onSuccess?: (medicament: MedicamentAdmin) => void } = {},
) => {
  const invalidate = useInvalidator();
  return useMutation({
    mutationFn: ({ id, actif }: { id: number; actif: boolean }) =>
      updateMedicament({ id, data: { actif } }),
    onSuccess: (medicament) => opts.onSuccess?.(medicament),
    // Rendue : le bouton attend la liste relue, qui dit l'état réel.
    onSettled: invalidate,
  });
};
