'use client';

import { type ReactNode } from 'react';

import { useUser } from '@/lib/auth';
import {
  Permission,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
} from '@/lib/authorization';
import { hasCapability, useMyCapabilities } from '@/lib/capabilities';
import { PERMISSION_TO_CAPABILITY } from '@/lib/permission-capability-map';

export interface CanProps {
  /** Permission unique à vérifier */
  permission?: Permission;
  /** Liste de permissions à vérifier */
  permissions?: Permission[];
  /** Mode de vérification: 'any' (au moins une) ou 'all' (toutes) */
  mode?: 'any' | 'all';
  /**
   * Capacité serveur arbitrant cet écran, quand elle ne se déduit pas de la
   * permission.
   *
   * `PERMISSION_TO_CAPABILITY` suffit quand la correspondance est de un à un.
   * Elle ne l'est pas toujours : `ai-reports:generate` couvre à la fois
   * l'accès au chat (`ai.chat.access`) et la génération de rapports
   * (`ai.reports.generate`). Mapper la permission trancherait pour l'une au
   * détriment de l'autre ; cette prop laisse l'appelant nommer la bonne.
   *
   * Les entrées de la barre latérale portaient déjà ce couple
   * permission + capability — `Can` ne savait simplement pas le lire, si bien
   * qu'une navigation directe vers l'URL affichait un écran que le menu
   * masquait pourtant.
   */
  capability?: string;
  /** Contenu à afficher si autorisé */
  children: ReactNode;
  /** Contenu alternatif si non autorisé */
  fallback?: ReactNode;
}

/**
 * Composant de contrôle d'accès basé sur les permissions
 *
 * @example
 * // Permission unique
 * <Can permission="exams:clinical:edit">
 *   <Button>Modifier</Button>
 * </Can>
 *
 * @example
 * // Plusieurs permissions (mode 'any' par défaut)
 * <Can permissions={['exams:clinical:edit', 'exams:technical:edit']}>
 *   <Button>Modifier</Button>
 * </Can>
 *
 * @example
 * // Toutes les permissions requises
 * <Can permissions={['patients:view', 'patients:edit']} mode="all">
 *   <Button>Gérer le patient</Button>
 * </Can>
 *
 * @example
 * // Avec fallback
 * <Can permission="reports:export" fallback={<span>Non autorisé</span>}>
 *   <Button>Exporter</Button>
 * </Can>
 */
function useEvaluateCan({
  permission,
  permissions,
  capability,
  mode = 'any',
}: Pick<CanProps, 'permission' | 'permissions' | 'capability' | 'mode'>):
  | boolean
  | null {
  const { user } = useUser();
  const { data: mesCapacites } = useMyCapabilities({ enabled: !!user });

  const estAutorise = (p: Permission): boolean => {
    const capacite = PERMISSION_TO_CAPABILITY[p];
    if (capacite && mesCapacites) {
      return hasCapability(mesCapacites, capacite);
    }
    return hasPermission(user, p);
  };

  if (capability) {
    if (mesCapacites) {
      return hasCapability(mesCapacites, capability);
    }
    return Boolean(permission && hasPermission(user, permission));
  }

  if (permission) {
    return estAutorise(permission);
  }

  if (permissions && permissions.length > 0) {
    const toutesMappees = permissions.every(
      (p) => p in PERMISSION_TO_CAPABILITY,
    );
    return toutesMappees && mesCapacites
      ? mode === 'all'
        ? permissions.every(estAutorise)
        : permissions.some(estAutorise)
      : mode === 'all'
        ? hasAllPermissions(user, permissions)
        : hasAnyPermission(user, permissions);
  }

  return null;
}

export function Can({
  permission,
  permissions,
  capability,
  mode = 'any',
  children,
  fallback = null,
}: CanProps) {
  const decision = useEvaluateCan({
    permission,
    permissions,
    capability,
    mode,
  });
  if (decision === null) {
    return <>{children}</>;
  }
  return decision ? <>{children}</> : <>{fallback}</>;
}

/**
 * Composant inverse de Can - affiche le contenu si NON autorisé
 */
export function Cannot({
  permission,
  permissions,
  capability,
  mode = 'any',
  children,
  fallback = null,
}: CanProps) {
  const decision = useEvaluateCan({
    permission,
    permissions,
    capability,
    mode,
  });
  if (decision === null) {
    return <>{fallback}</>;
  }
  return !decision ? <>{children}</> : <>{fallback}</>;
}
