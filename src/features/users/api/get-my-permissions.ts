import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

export type MesPermissions = {
  role: string;
  is_superuser: boolean;
  /** Capacités et gardes de rôle que le serveur accorde à la personne. */
  permissions: string[];
};

export const getMyPermissions = (): Promise<MesPermissions> =>
  api.get('/users/me/permissions/');

export const useMyPermissions = () =>
  useQuery({ queryKey: ['mes-permissions'], queryFn: getMyPermissions });
