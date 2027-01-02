import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

/** Ferme toutes les sessions de la personne, celle de cet appareil comprise. */
export const logoutAll = (): Promise<unknown> =>
  api.post('/auth/jwt/logout-all/');

export const useLogoutAll = (options?: { onSuccess?: () => void }) =>
  useMutation({ mutationFn: logoutAll, onSuccess: options?.onSuccess });
