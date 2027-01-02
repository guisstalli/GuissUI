import { useQueryClient } from '@tanstack/react-query';
import { getSession, signIn, signOut, useSession } from 'next-auth/react';
import { useCallback } from 'react';

import { effacerTousLesBrouillons } from './brouillons-examen';

export { useSession, signIn, signOut };

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const useUser = () => {
  const { data: session, status } = useSession();

  const user: AuthUser | undefined = session?.user
    ? {
        id: session.user.id,
        email: session.user.email ?? '',
        name: session.user.name ?? '',
        role: session.user.role,
      }
    : undefined;

  return {
    user,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    error: session?.error,
  };
};

export const useLogin = ({
  onSuccess,
}: {
  /** Reçoit le rôle du compte, qui décide de la page d'arrivée. */
  onSuccess?: (role: string | undefined) => void;
} = {}) => {
  const login = useCallback(
    async (email: string, password: string) => {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });
      if (result?.ok && !result.error && onSuccess) {
        const session = await getSession();
        onSuccess(session?.user?.role);
      }
      return result;
    },
    [onSuccess],
  );

  return { login };
};

/**
 * Déconnexion volontaire. Les brouillons ne s'effacent qu'une fois la session
 * fermée : si le réseau coupe, on reste sur la page et la saisie doit rester
 * protégée.
 */
export const deconnecter = async (): Promise<void> => {
  await signOut({ callbackUrl: '/auth/login' });
  effacerTousLesBrouillons();
};

export const useLogout = ({ onSuccess }: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();

  const logout = useCallback(async () => {
    await signOut({ redirect: false });
    // Purge le cache TanStack Query : sans rechargement de page, les données
    // patients resteraient en mémoire après déconnexion (poste partagé).
    queryClient.clear();
    effacerTousLesBrouillons();
    onSuccess?.();
  }, [onSuccess, queryClient]);

  return {
    logout,
    logoutWithRedirect: () => {
      queryClient.clear();
      return deconnecter();
    },
  };
};

export const useHasRole = (role: string): boolean => {
  const { user } = useUser();
  return user?.role === role;
};

export const useHasAnyRole = (roles: string[]): boolean => {
  const { user } = useUser();
  return roles.some((r) => user?.role === r);
};
