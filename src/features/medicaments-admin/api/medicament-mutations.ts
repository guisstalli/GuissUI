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
  data: Partial<MedicamentInput>;
}): Promise<MedicamentAdmin> =>
  api.patch(`/depistage/medicaments/${id}/`, data);

const toggleMedicament = (id: number): Promise<MedicamentAdmin> =>
  api.post(`/depistage/medicaments/${id}/toggle/`);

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

export const useToggleMedicament = (
  opts: { onSuccess?: (medicament: MedicamentAdmin) => void } = {},
) => {
  const invalidate = useInvalidator();
  return useMutation({
    mutationFn: toggleMedicament,
    onSuccess: (medicament) => {
      invalidate();
      opts.onSuccess?.(medicament);
    },
  });
};
