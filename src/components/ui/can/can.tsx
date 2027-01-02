'use client';

import { type ReactNode } from 'react';

import { useUser } from '@/lib/auth';
import { Permission, hasPermission } from '@/lib/authorization';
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
  /**
   * Contenu affiché tant que le serveur n'a pas répondu. Par défaut, la place
   * de `children` reste vide.
   */
  attente?: ReactNode;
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
}: Pick<CanProps, 'permission' | 'permissions' | 'capability' | 'mode'>): {
  /** `null` : rien à vérifier. */
  autorise: boolean | null;
  /** Le serveur arbitre ce droit et n'a pas encore répondu. */
  enAttente: boolean;
} {
  const { user } = useUser();
  const {
    data: mesCapacites,
    isLoading,
    errorUpdateCount,
  } = useMyCapabilities({
    enabled: !!user,
  });
  // Après un premier échec, une relecture ne remet pas en attente : retirer
  // `children` les remonterait, et chaque montage relance la lecture.
  const sansReponse = !mesCapacites && isLoading && !errorUpdateCount;

  const estAutorise = (p: Permission): boolean => {
    const capacite = PERMISSION_TO_CAPABILITY[p];
    if (capacite && mesCapacites) {
      return hasCapability(mesCapacites, capacite);
    }
    return hasPermission(user, p);
  };

  if (capability) {
    return {
      autorise: mesCapacites
        ? hasCapability(mesCapacites, capability)
        : Boolean(permission && hasPermission(user, permission)),
      enAttente: sansReponse,
    };
  }

  if (permission) {
    return {
      autorise: estAutorise(permission),
      enAttente: sansReponse && permission in PERMISSION_TO_CAPABILITY,
    };
  }

  if (permissions && permissions.length > 0) {
    const toutesMappees = permissions.every(
      (p) => p in PERMISSION_TO_CAPABILITY,
    );
    const verifier = toutesMappees
      ? estAutorise
      : (p: Permission) => hasPermission(user, p);
    return {
      autorise:
        mode === 'all'
          ? permissions.every(verifier)
          : permissions.some(verifier),
      enAttente: sansReponse && toutesMappees,
    };
  }

  return { autorise: null, enAttente: false };
}

export function Can({
  permission,
  permissions,
  capability,
  mode = 'any',
  children,
  fallback = null,
  attente,
}: CanProps) {
  const { autorise, enAttente } = useEvaluateCan({
    permission,
    permissions,
    capability,
    mode,
  });
  if (enAttente) {
    if (attente !== undefined) return <>{attente}</>;
    // Le rôle dit seulement s'il faut garder une place ; `visibility: hidden`
    // ne montre rien et ne laisse rien cliquer. Un bouton n'apparaît donc
    // jamais pour disparaître à la réponse du serveur.
    return autorise ? (
      <span className="invisible contents">{children}</span>
    ) : null;
  }
  if (autorise === null) {
    return <>{children}</>;
  }
  return autorise ? <>{children}</> : <>{fallback}</>;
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
}: Omit<CanProps, 'attente'>) {
  const { autorise, enAttente } = useEvaluateCan({
    permission,
    permissions,
    capability,
    mode,
  });
  if (enAttente) return null;
  if (autorise === null) {
    return <>{fallback}</>;
  }
  return !autorise ? <>{children}</> : <>{fallback}</>;
}
